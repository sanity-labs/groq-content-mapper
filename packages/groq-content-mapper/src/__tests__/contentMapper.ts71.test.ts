import {access, cp, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

import {afterEach, beforeAll, describe, expect, test} from 'vitest'

import {
  exampleTsconfig,
  FIXTURES,
  hoverTs71,
  linkPackage,
  type LspLocation,
  type LspPosition,
  PACKAGE_ROOT,
  postCardsWithFunctions,
  runTsc71,
  startTs71,
  writeExampleProject,
} from './exampleProject.js'

// Drives the built mapper, `dist/bin/contentMapper.js`, through a real TypeScript 7.1 `tsc`.
// `pnpm test` builds first; run `pnpm build` before running this file on its own.
const MAPPER = join(PACKAGE_ROOT, 'dist', 'bin', 'contentMapper.js')
// No `extensions`: the package's manifest declares `.groq`.
const ENTRY = {package: '@sanity-labs/groq-content-mapper'}

const SHOP_SCHEMA = JSON.stringify([
  {
    attributes: {
      _id: {type: 'objectAttribute', value: {type: 'string'}},
      _type: {type: 'objectAttribute', value: {type: 'string', value: 'product'}},
      price: {type: 'objectAttribute', value: {type: 'number'}},
      sku: {type: 'objectAttribute', value: {type: 'string'}},
    },
    name: 'product',
    type: 'document',
  },
])

const SHOP_CHECK = `import products, {type QueryParams, type QueryResponse} from './products.groq'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T

export type _Products = Expect<Equal<QueryResponse, Array<{sku: string; price: number}>>>
export type _NoParams = Expect<Equal<QueryParams, Record<string, never>>>
export const text: string = products
`

const NAVIGATION_CHECK = `import type {QueryParams, QueryResponse} from './queries/postBySlug.groq'

export const params: QueryParams = {slug: 'hello-world'}
export declare const post: QueryResponse
export const title = post?.title
`

/**
 * `locations` with each file URI spelled one way. On Windows the language server writes
 * `file:///c%3A/…` where Node writes `file:///C:/…`, and keeps a `~` that Node escapes.
 */
function comparable(locations: LspLocation[] | null): LspLocation[] | undefined {
  return locations?.map(({range, uri}) => ({range, uri: comparableUri(uri)}))
}

function comparableUri(uri: string): string {
  return decodeURIComponent(uri).toLowerCase()
}

/** Where `needle` first starts in `text`, plus `offset`, as a language server position. */
function positionOf(text: string, needle: string, offset = 0): LspPosition {
  const index = text.indexOf(needle) + offset
  const before = text.slice(0, index).split('\n')
  return {character: before.at(-1)!.length, line: before.length - 1}
}

let directory: string

async function setup(): Promise<string> {
  directory = await mkdtemp(join(tmpdir(), 'groq-content-mapper-ts71-'))
  await linkPackage(directory)
  return directory
}

beforeAll(async () => {
  await access(MAPPER).catch(() => {
    throw new Error(`${MAPPER} is missing. Run "pnpm build" first.`)
  })
})

afterEach(async () => {
  if (!directory) return
  // Windows keeps a directory locked briefly after the language server and its content mapper
  // exit. The hover test waits for them; this still retries if the handle is slow to drop.
  for (let attempt = 0; ; attempt++) {
    try {
      // oxlint-disable-next-line no-await-in-loop -- retries are sequential after EBUSY/EPERM
      await rm(directory, {force: true, recursive: true})
      return
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code
      if ((code !== 'EBUSY' && code !== 'EPERM') || attempt === 20) throw error
      // oxlint-disable-next-line no-await-in-loop -- each retry waits for the previous lock
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
  }
})

describe('TypeScript 7.1 content mapper', () => {
  test('type-checks the example through --runExternalCode', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options: {schema: './schema.json'}}]}),
    )

    expect(await runTsc71(dir)).toBe('')
  }, 120_000)

  test('declares .groq in its package.json, which an `extensions` array in the entry replaces', async () => {
    const manifest = JSON.parse(await readFile(join(PACKAGE_ROOT, 'package.json'), 'utf8')) as {
      typescript: {contentMapper: {extensions: string[]}}
    }
    expect(manifest.typescript.contentMapper.extensions).toEqual(['.groq'])

    const dir = await setup()
    await writeExampleProject(dir)
    await cp(join(dir, 'queries', 'posts.groq'), join(dir, 'queries', 'posts.sanity.groq'))
    await writeFile(
      join(dir, 'check.ts'),
      "import posts from './queries/posts.sanity.groq'\n\nexport const text: string = posts\n",
    )
    const options = {schema: './schema.json'}
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, extensions: ['.sanity.groq'], options}]}),
    )
    expect(await runTsc71(dir)).toBe('')

    // `.groq` is no longer mapped once the entry names other extensions.
    await writeFile(
      join(dir, 'check.ts'),
      "import posts from './queries/posts.groq'\n\nexport const text: string = posts\n",
    )
    await expect(runTsc71(dir)).rejects.toThrow(/check\.ts\(1,19\): error TS2307/)

    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, extensions: ['.groq'], options}]}),
    )
    expect(await runTsc71(dir)).toBe('')
  }, 120_000)

  test.each([
    {module: 'NodeNext', moduleResolution: 'NodeNext'},
    {module: 'Preserve', moduleResolution: 'Bundler'},
  ])(
    'type-checks the example in a CommonJS package, with module $module',
    async (compilerOptions) => {
      const dir = await setup()
      await writeExampleProject(dir, {commonjs: true})
      await writeFile(
        join(dir, 'tsconfig.json'),
        exampleTsconfig({
          compilerOptions,
          contentMappers: [{...ENTRY, options: {schema: './schema.json'}}],
        }),
      )

      expect(await runTsc71(dir)).toBe('')
    },
    120_000,
  )

  test('shows the query as written on its own lines when the import is hovered', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options: {schema: './schema.json'}}]}),
    )
    const source = await readFile(join(FIXTURES, 'queries', 'postsBySearch.groq'), 'utf8')
    const shown = source.replace(/(?:\r?\n)+$/, '')
    expect(shown.split('\n').length).toBeGreaterThan(1)

    // Line 6 of check.ts: `import postsBySearch from './queries/postsBySearch.groq'`.
    const markdown = await hoverTs71(dir, 'check.ts', {character: 10, line: 5})
    // The signature escapes the line breaks; the doc comment below it keeps the source's.
    expect(markdown).toContain(`const query: ${JSON.stringify(source)} & {`)
    expect(markdown).toContain(`\`\`\`groq\n${shown}\n\`\`\``)
    expect(markdown).toContain(') | order(_score desc) [$start...$end] {')
    expect(markdown).not.toContain('SanityQueries')
    expect(markdown).not.toContain('declare global')
  }, 120_000)

  test('reports a syntax error at the .groq file, with groq as the source', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await writeFile(join(dir, 'bad.groq'), '*[_type == "post"\n')
    await writeFile(join(dir, 'check.ts'), "import bad from './bad.groq'\n\nexport {bad}\n")
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options: {schema: './schema.json'}}]}),
    )

    await expect(runTsc71(dir)).rejects.toThrow(/bad\.groq\(1,18\): error groq2: Syntax error/)
  }, 120_000)

  test('reports a call to an undefined function at the call, in UTF-16 columns', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    const query = '*[_type == "\u{1F984}"]{"n": nope(title)}\n'
    await writeFile(join(dir, 'bad.groq'), query)
    await writeFile(join(dir, 'check.ts'), "import bad from './bad.groq'\n\nexport {bad}\n")
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options: {schema: './schema.json'}}]}),
    )

    // The emoji is two UTF-16 code units and four UTF-8 bytes: `nope` is the 23rd column.
    await expect(runTsc71(dir)).rejects.toThrow(
      /bad\.groq\(1,23\): error groq2: Undefined function: nope/,
    )

    const server = await startTs71(dir)
    try {
      const report = await server.ask<{items: {message: string; range: LspLocation['range']}[]}>(
        'textDocument/diagnostic',
        'bad.groq',
        {},
        (result) => (result?.items.length ?? 0) > 0,
      )
      const start = positionOf(query, 'nope')
      expect(report?.items).toEqual([
        expect.objectContaining({
          message: 'Undefined function: nope',
          range: {end: {...start, character: start.character + 4}, start},
        }),
      ])
    } finally {
      await server.close()
    }
  }, 120_000)

  test('shows the keys and params in the .groq file, and goes to them from TypeScript', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await writeFile(join(dir, 'check.ts'), NAVIGATION_CHECK)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options: {schema: './schema.json'}}]}),
    )
    expect(await runTsc71(dir)).toBe('')

    const file = 'queries/postBySlug.groq'
    const uri = comparableUri(pathToFileURL(join(dir, file)).href)
    // `*[_type == "post" && slug.current == $slug][0]{title, "author": author->name}`
    const query = await readFile(join(dir, file), 'utf8')
    const rangeOf = (needle: string, offset: number, length: number) => {
      const start = positionOf(query, needle, offset)
      return {end: {...start, character: start.character + length}, start}
    }
    const server = await startTs71(dir)
    try {
      const hover = async (position: LspPosition) =>
        (
          await server.ask<{contents: {value: string}}>(
            'textDocument/hover',
            file,
            {position},
            (result) => result !== null,
          )
        )?.contents.value
      expect(await hover(positionOf(query, '{title', 2))).toContain(
        '(property) title: string | null',
      )
      expect(await hover(positionOf(query, '"author"', 2))).toContain(
        '(property) author: string | null',
      )
      expect(await hover(positionOf(query, '$slug', 2))).toContain('(property) slug: string')

      const definition = async (position: LspPosition) =>
        comparable(
          await server.ask<LspLocation[]>(
            'textDocument/definition',
            'check.ts',
            {position},
            (result) => (result?.length ?? 0) > 0,
          ),
        )
      expect(await definition(positionOf(NAVIGATION_CHECK, 'post?.title', 7))).toEqual([
        {range: rangeOf('{title', 1, 5), uri},
      ])
      expect(await definition(positionOf(NAVIGATION_CHECK, '{slug', 1))).toEqual([
        {range: rangeOf('$slug', 1, 4), uri},
      ])
      // The exports are anchored at the start of the file.
      expect(await definition(positionOf(NAVIGATION_CHECK, 'QueryResponse', 1))).toEqual([
        {range: rangeOf('', 0, 0), uri},
      ])

      const used = positionOf(NAVIGATION_CHECK, 'post?.title', 6)
      const references = await server.ask<LspLocation[]>(
        'textDocument/references',
        file,
        {context: {includeDeclaration: true}, position: positionOf(query, '{title', 1)},
        (result) => (result?.length ?? 0) > 1,
      )
      expect(comparable(references)).toEqual(
        expect.arrayContaining([
          {range: rangeOf('{title', 1, 5), uri},
          {
            range: {end: {...used, character: used.character + 5}, start: used},
            uri: comparableUri(pathToFileURL(join(dir, 'check.ts')).href),
          },
        ]),
      )
    } finally {
      await server.close()
    }
  }, 120_000)

  test('types two folders against two schemas from one mapper entry, with `schemas`', async () => {
    const dir = await setup()
    await writeExampleProject(join(dir, 'blog'))
    await mkdir(join(dir, 'shop'))
    await writeFile(join(dir, 'shop', 'schema.json'), SHOP_SCHEMA)
    await writeFile(join(dir, 'shop', 'products.groq'), '*[_type == "product"]{sku, price}\n')
    await writeFile(join(dir, 'shop', 'check.ts'), SHOP_CHECK)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({
        contentMappers: [
          {
            ...ENTRY,
            options: {
              schemas: [
                {include: 'blog', schema: 'blog/schema.json'},
                {include: 'shop', schema: 'shop/schema.json'},
              ],
            },
          },
        ],
        files: ['blog/check.ts', 'shop/check.ts'],
      }),
    )

    expect(await runTsc71(dir)).toBe('')
  }, 120_000)

  test('scopes `schemas` by glob', async () => {
    const dir = await setup()
    await writeExampleProject(join(dir, 'blog'))
    await mkdir(join(dir, 'shop'))
    await writeFile(join(dir, 'shop', 'schema.json'), SHOP_SCHEMA)
    await writeFile(join(dir, 'shop', 'products.groq'), '*[_type == "product"]{sku, price}\n')
    await writeFile(join(dir, 'shop', 'check.ts'), SHOP_CHECK)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({
        contentMappers: [
          {
            ...ENTRY,
            options: {
              schemas: [
                {include: 'blog/**/*.groq', schema: 'blog/schema.json'},
                {include: '*/products.groq', schema: 'shop/schema.json'},
              ],
            },
          },
        ],
        files: ['blog/check.ts', 'shop/check.ts'],
      }),
    )

    expect(await runTsc71(dir)).toBe('')
  }, 120_000)

  test('resolves a package.json `imports` alias to the file, so its folder\u2019s schema applies', async () => {
    const dir = await setup()
    await writeExampleProject(join(dir, 'src', 'queries', 'blog'))
    await mkdir(join(dir, 'src', 'queries', 'shop'), {recursive: true})
    await writeFile(join(dir, 'src', 'queries', 'shop', 'schema.json'), SHOP_SCHEMA)
    await writeFile(
      join(dir, 'src', 'queries', 'shop', 'products.groq'),
      '*[_type == "product"]{sku, price}\n',
    )
    // The alias names the folder, and the mapper sees the resolved path under it.
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({imports: {'#queries/*': './src/queries/*'}, type: 'module'}),
    )
    await writeFile(
      join(dir, 'src', 'check.ts'),
      `import posts from '#queries/blog/queries/posts.groq'
import products from '#queries/shop/products.groq'
import type {QueryResponse as Posts} from '#queries/blog/queries/posts.groq'
import type {QueryResponse as Products} from '#queries/shop/products.groq'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T

export type _Posts = Expect<Equal<Posts, Array<{title: string | null; role: 'admin' | 'member' | null}>>>
export type _Products = Expect<Equal<Products, Array<{sku: string; price: number}>>>
export const text: string = posts + products
`,
    )
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({
        contentMappers: [
          {
            ...ENTRY,
            options: {
              schemas: [
                {include: 'src/queries/blog', schema: 'src/queries/blog/schema.json'},
                {include: 'src/queries/shop', schema: 'src/queries/shop/schema.json'},
              ],
            },
          },
        ],
        files: ['src/check.ts'],
      }),
    )

    expect(await runTsc71(dir)).toBe('')
  }, 120_000)

  test('reports a misspelled option against the tsconfig', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({
        contentMappers: [{...ENTRY, options: {schema: './schema.json', shcema: 1}}],
      }),
    )

    await expect(runTsc71(dir)).rejects.toThrow(/tsconfig\.json\(\d+,\d+\): error groq1: .*shcema/)
  }, 120_000)

  test('types the query as written with the custom functions it calls prepended', async () => {
    const dir = await setup()
    await writeExampleProject(dir)
    await cp(join(FIXTURES, 'functions'), dir, {recursive: true})
    const typed = await postCardsWithFunctions(dir, {minify: false})
    const delivered = await postCardsWithFunctions(dir)
    await writeFile(
      join(dir, 'check.ts'),
      `import postCards, {type QueryResponse} from './postCards.groq'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T

const typed = ${JSON.stringify(typed)}
const delivered = ${JSON.stringify(delivered)}
export const text: typeof typed = postCards
// @ts-expect-error the type is the query as written, not the string a loader delivers
export const runtime: typeof postCards = delivered
export type _Cards = Expect<Equal<QueryResponse, Array<{card: {title: string | null; slug: string; author: {name: string | null; slug: string | null} | null}}>>>
`,
    )
    const options = {functions: 'lib/*.groq', schema: './schema.json'}
    await writeFile(
      join(dir, 'tsconfig.json'),
      exampleTsconfig({contentMappers: [{...ENTRY, options}]}),
    )
    expect(await runTsc71(dir)).toBe('')

    await writeFile(
      join(dir, 'lib', 'author.groq'),
      'fn author::summary($author) = $author.name;\n',
    )
    await expect(runTsc71(dir)).rejects.toThrow(
      /postCards\.groq\(2,11\): error groq5: The custom GROQ functions cannot all be used:\n- Invalid function definition author::summary .*must be a projection/,
    )
  }, 120_000)

  test('merges SanityQueries in supplemental output for InferImageValue, InferValue and InferStrictComponents in tsc and tsc --lsp', async () => {
    const mediaSchema = JSON.stringify([
      {
        attributes: {
          _id: {type: 'objectAttribute', value: {type: 'string'}},
          _type: {type: 'objectAttribute', value: {type: 'string', value: 'sanity.imageAsset'}},
          url: {optional: true, type: 'objectAttribute', value: {type: 'string'}},
        },
        name: 'sanity.imageAsset',
        type: 'document',
      },
      {
        name: 'sanity.imageAsset.reference',
        type: 'type',
        value: {
          attributes: {
            _ref: {type: 'objectAttribute', value: {type: 'string'}},
            _type: {type: 'objectAttribute', value: {type: 'string', value: 'reference'}},
          },
          dereferencesTo: 'sanity.imageAsset',
          type: 'object',
        },
      },
      {
        attributes: {
          _id: {type: 'objectAttribute', value: {type: 'string'}},
          _type: {type: 'objectAttribute', value: {type: 'string', value: 'page'}},
          avatar: {
            optional: true,
            type: 'objectAttribute',
            value: {
              attributes: {
                _type: {type: 'objectAttribute', value: {type: 'string', value: 'image'}},
                asset: {
                  optional: true,
                  type: 'objectAttribute',
                  value: {name: 'sanity.imageAsset.reference', type: 'inline'},
                },
              },
              type: 'object',
            },
          },
          body: {
            optional: true,
            type: 'objectAttribute',
            value: {
              of: {
                of: [
                  {
                    attributes: {
                      _key: {type: 'objectAttribute', value: {type: 'string'}},
                      _type: {type: 'objectAttribute', value: {type: 'string', value: 'block'}},
                      children: {
                        optional: true,
                        type: 'objectAttribute',
                        value: {
                          of: {
                            attributes: {
                              _key: {type: 'objectAttribute', value: {type: 'string'}},
                              _type: {
                                type: 'objectAttribute',
                                value: {type: 'string', value: 'span'},
                              },
                              text: {
                                optional: true,
                                type: 'objectAttribute',
                                value: {type: 'string'},
                              },
                            },
                            type: 'object',
                          },
                          type: 'array',
                        },
                      },
                    },
                    type: 'object',
                  },
                  {
                    attributes: {
                      _key: {type: 'objectAttribute', value: {type: 'string'}},
                      _type: {type: 'objectAttribute', value: {type: 'string', value: 'callout'}},
                      text: {type: 'objectAttribute', value: {type: 'string'}},
                      tone: {
                        type: 'objectAttribute',
                        value: {
                          of: [
                            {type: 'string', value: 'info'},
                            {type: 'string', value: 'warn'},
                          ],
                          type: 'union',
                        },
                      },
                    },
                    type: 'object',
                  },
                ],
                type: 'union',
              },
              type: 'array',
            },
          },
          coverImage: {
            optional: true,
            type: 'objectAttribute',
            value: {
              attributes: {
                _type: {type: 'objectAttribute', value: {type: 'string', value: 'image'}},
                alt: {optional: true, type: 'objectAttribute', value: {type: 'string'}},
                asset: {
                  optional: true,
                  type: 'objectAttribute',
                  value: {name: 'sanity.imageAsset.reference', type: 'inline'},
                },
              },
              type: 'object',
            },
          },
        },
        name: 'page',
        type: 'document',
      },
    ])

    const dir = await setup()
    await mkdir(join(dir, 'lib'), {recursive: true})
    await mkdir(join(dir, 'queries'), {recursive: true})
    await writeFile(join(dir, 'package.json'), '{"type": "module"}\n')
    await writeFile(join(dir, 'schema.json'), mediaSchema)
    // Function-only file under `"include": ["."]`: must produce zero diagnostics and no SanityQueries entry.
    await writeFile(
      join(dir, 'lib', 'image.groq'),
      'fn image::withAlt($img) = $img{_type, asset, alt};\n',
    )
    await writeFile(
      join(dir, 'queries', 'home.groq'),
      '*[_type == "page"][0]{\n  "cover": image::withAlt(coverImage),\n  body\n}\n',
    )
    await writeFile(join(dir, 'queries', 'avatar.groq'), '*[_type == "page"][0]{avatar}\n')

    const checkCode = `import homeQuery, {type QueryResponse as HomeResponse} from './queries/home.groq'
import avatarQuery, {type QueryResponse as AvatarResponse} from './queries/avatar.groq'

type Equal<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Expect<T extends true> = T

// Structural equivalents of @sanity/image-url InferImageValue and @portabletext/react InferValue / InferStrictComponents.
type ReferenceTarget<T> = T[Extract<keyof T, symbol>]
type IsImageAssetRef<T> = T extends {_ref: string} ? ('sanity.imageAsset' extends ReferenceTarget<T> ? true : false) : false
type ExtractImages<T, Depth extends unknown[] = []> = Depth['length'] extends 6
  ? never
  : T extends null | undefined | string | number | boolean
    ? never
    : T extends readonly (infer Item)[]
      ? ExtractImages<Item, [...Depth, unknown]>
      : T extends {asset?: infer Asset}
        ? true extends IsImageAssetRef<NonNullable<Asset>>
          ? T
          : {[K in keyof T]-?: ExtractImages<T[K], [...Depth, unknown]>}[keyof T]
        : T extends object
          ? {[K in keyof T]-?: ExtractImages<T[K], [...Depth, unknown]>}[keyof T]
          : never
type InferImageValue<T> = ExtractImages<T>

type PortableTextSpan = {_type: 'span'; text?: string}
type ExtractPortableText<T, Depth extends unknown[] = []> = Depth['length'] extends 6
  ? never
  : T extends readonly (infer Item)[]
    ? Extract<Item, {_type: 'block'; children?: readonly PortableTextSpan[] | null}> extends never
      ? ExtractPortableText<Item, [...Depth, unknown]>
      : T
    : T extends object
      ? {[K in keyof T]-?: ExtractPortableText<T[K], [...Depth, unknown]>}[keyof T]
      : never
type InferValue<T> = ExtractPortableText<T>
type CustomBlocks<V> = V extends readonly (infer Item)[] ? Exclude<Item, {_type: 'block'}> : never
type InferStrictComponents<V> = {
  types: {[B in CustomBlocks<V> as B extends {_type: infer K extends string} ? K : never]: (props: {value: B}) => string}
}

export type _MergedQueries = Expect<Equal<SanityQueries[keyof SanityQueries], HomeResponse | AvatarResponse>>
export type ImageProp = InferImageValue<SanityQueries[keyof SanityQueries]>
export type PortableValue = InferValue<SanityQueries[keyof SanityQueries]>
export type ExpectedCover = Extract<NonNullable<NonNullable<HomeResponse>['cover']>, {_type: 'image'}>
export type ExpectedAvatar = NonNullable<NonNullable<AvatarResponse>['avatar']>
export type _ExactImageProp = Expect<Equal<ImageProp, ExpectedCover | ExpectedAvatar>>
export type _ExactPortableValue = Expect<Equal<PortableValue, NonNullable<NonNullable<HomeResponse>['body']>>>
export type _NotUnknown = Expect<Equal<unknown extends SanityQueries[keyof SanityQueries] ? true : false, false>>

export const validComponents: InferStrictComponents<PortableValue> = {
  types: {
    callout: ({value}) => \`\${value.tone}: \${value.text}\`,
  },
}
export const missingCallout: InferStrictComponents<PortableValue> = {
  // @ts-expect-error callout handler is required by InferStrictComponents
  types: {},
}
export const queries = [homeQuery, avatarQuery]
`
    await writeFile(join(dir, 'check.ts'), checkCode)
    await writeFile(
      join(dir, 'tsconfig.json'),
      JSON.stringify(
        {
          compilerOptions: {
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
            noEmit: true,
            skipLibCheck: true,
            strict: true,
            target: 'ES2023',
            types: [],
          },
          contentMappers: [{...ENTRY, options: {functions: 'lib/*.groq', schema: './schema.json'}}],
          include: ['.'],
        },
        null,
        2,
      ),
    )

    expect(await runTsc71(dir)).toBe('')

    const server = await startTs71(dir)
    try {
      const importHover = await server.ask<{contents?: {value?: string}}>(
        'textDocument/hover',
        'check.ts',
        {position: positionOf(checkCode, 'homeQuery', 2)},
        (result) => (result?.contents?.value ?? '').includes('__groqResult'),
      )
      expect(importHover?.contents?.value).toContain('fn image::withAlt($img)')
      expect(importHover?.contents?.value).not.toContain('SanityQueries')
      expect(importHover?.contents?.value).not.toContain('declare global')

      const imagePropHover = await server.ask<{contents?: {value?: string}}>(
        'textDocument/hover',
        'check.ts',
        {position: positionOf(checkCode, 'ImageProp', 2)},
        (result) => (result?.contents?.value ?? '').includes('alt:'),
      )
      expect(imagePropHover?.contents?.value).toContain('alt: string | null')

      for (const file of [
        'check.ts',
        'lib/image.groq',
        'queries/home.groq',
        'queries/avatar.groq',
      ]) {
        // oxlint-disable-next-line no-await-in-loop -- sequential LSP requests on one stdio session
        const report = await server.ask<{items: unknown[]}>(
          'textDocument/diagnostic',
          file,
          {},
          (result) => result !== null,
        )
        expect(report?.items).toEqual([])
      }
    } finally {
      await server.close()
    }
  }, 120_000)

  test('reports TS2717 at the .groq file when two schemas register different types for the same query, unless overloadClientMethods is false', async () => {
    const dir = await setup()
    await writeExampleProject(join(dir, 'blog'))
    await mkdir(join(dir, 'shop'))
    await writeFile(join(dir, 'shop', 'schema.json'), SHOP_SCHEMA)
    // Same query text in both folders, yielding `Array<{sku: string; price: number}>` in shop and `Array<never>` in blog.
    const sameQuery = '*[_type == "product"]{sku, price}\n'
    await writeFile(join(dir, 'shop', 'products.groq'), sameQuery)
    await writeFile(join(dir, 'blog', 'products.groq'), sameQuery)
    await writeFile(join(dir, 'shop', 'check.ts'), SHOP_CHECK)
    await writeFile(
      join(dir, 'blog', 'productsCheck.ts'),
      "import products, {type QueryResponse} from './products.groq'\nexport type Empty = QueryResponse\nexport const q: string = products\n",
    )

    const writeConfig = (overloadClientMethods?: boolean) =>
      writeFile(
        join(dir, 'tsconfig.json'),
        exampleTsconfig({
          contentMappers: [
            {
              ...ENTRY,
              options: {
                schemas: [
                  {include: 'blog', schema: 'blog/schema.json'},
                  {
                    include: 'shop',
                    ...(overloadClientMethods === undefined ? {} : {overloadClientMethods}),
                    schema: 'shop/schema.json',
                  },
                ],
              },
            },
          ],
          files: ['blog/check.ts', 'blog/productsCheck.ts', 'shop/check.ts'],
        }),
      )

    await writeConfig()
    await expect(runTsc71(dir)).rejects.toThrow(/products\.groq\(1,1\): error TS2717/)

    await writeConfig(false)
    expect(await runTsc71(dir)).toBe('')
  }, 120_000)
})
