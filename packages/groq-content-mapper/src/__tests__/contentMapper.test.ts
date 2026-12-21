import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import {SpanMapFeature, type SpanMapping} from 'ts-content-mapper'
import {afterEach, describe, expect, test} from 'vitest'

import {DIAGNOSTIC_SOURCE} from '../contentMapper.js'
import {GroqFileDiagnosticCode, groqQueryTypeText} from '../groqModule.js'
import {connect, type MapperConnection} from './mapperConnection.js'

const SCHEMA = new URL('fixtures/schema.json', import.meta.url)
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

interface Transformed {
  extension: string
  text: string

  diagnostics?: {code: number; length: number; messageText: string; start: number}[]
  mappings?: SpanMapping[]
  supplemental?: {extension: string; mappings?: SpanMapping[]; text: string}[]
}

interface Opened {
  configIdentity: string
  watchedFiles: string[]

  optionDiagnostics?: {code: number; messageText: string; path: (number | string)[]}[]
}

let directory: string | undefined
const connections: MapperConnection[] = []

async function project(files: Record<string, string> = {}): Promise<string> {
  directory = await mkdtemp(join(tmpdir(), 'groq-content-mapper-mapper-'))
  await Promise.all(
    Object.entries(files).map(async ([name, content]) => {
      await mkdir(join(directory!, name, '..'), {recursive: true})
      await writeFile(join(directory!, name), content)
    }),
  )
  return directory
}

afterEach(async () => {
  for (const connection of connections.splice(0)) connection.dispose()
  if (directory) await rm(directory, {force: true, recursive: true})
  directory = undefined
})

/**
 * A connection to the mapper, and `call`, which sends a request and resolves with its result,
 * or rejects with its error's code and message.
 */
function connectMapper() {
  const connection = connect()
  connections.push(connection)
  const call = async <T>(method: string, params: unknown): Promise<T> => {
    const {error, result} = await connection.request(method, params)
    if (error) throw Object.assign(new Error(error.message), {code: error.code})
    return result as T
  }
  return {call, connection}
}

/** A connection initialized as TypeScript 7.1 initializes it, opening projects as `p`. */
async function startMapper(positionEncodings = ['utf-8', 'utf-16']) {
  const {call, connection} = connectMapper()
  await call('initialize', {positionEncodings})
  return {
    call,
    connection,
    open: (params: {configFileName: string; options?: unknown; projectHandle?: string}) =>
      call<Opened>('openProject', {compilerOptions: {}, projectHandle: 'p', ...params}),
    transform: (params: {content: string; fileName: string; projectHandle?: string}) =>
      call<Transformed>('transform', {projectHandle: 'p', ...params}),
  }
}

const literal = (query: string) => `declare const query: ${groqQueryTypeText(query)} & {`

describe('ContentMapper', () => {
  test('serves initialize, openProject, transform and closeProject over stdio framing', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const projectHandle = '@sanity-labs/groq-content-mapper@0:0'
    const content = '*[_type == "post" && slug.current == $slug][0]{title}\n'
    const {call} = connectMapper()

    await expect(call('initialize', {positionEncodings: ['utf-8', 'utf-16']})).resolves.toEqual({
      diagnosticSource: DIAGNOSTIC_SOURCE,
      positionEncoding: 'utf-16',
    })
    const opened = await call<Opened>('openProject', {
      compilerOptions: {strict: true},
      configFileName: join(dir, 'tsconfig.json'),
      options: {schema: './schema.json'},
      projectHandle,
    })
    expect(opened.configIdentity).toMatch(/^[a-f0-9]{64}$/)
    expect(opened.optionDiagnostics).toBeUndefined()
    expect(opened.watchedFiles).toEqual([join(dir, 'schema.json')])
    const transformed = await call<Transformed>('transform', {
      content,
      fileName: join(dir, 'src', 'postBySlug.groq'),
      projectHandle,
    })
    expect(transformed.extension).toBe('.ts')
    expect(transformed.diagnostics).toBeUndefined()
    expect(transformed.text).toContain('// Source: src/postBySlug.groq')
    expect(transformed.text).toContain('slug: string;')
    expect(transformed.text).toContain('export default query;')
    expect(transformed.text).not.toContain('SanityQueries')
    expect(transformed.text).not.toContain('declare global')
    expect(transformed.supplemental).toEqual([
      {
        extension: '.ts',
        mappings: [
          [
            expect.any(Number),
            JSON.stringify(content).length,
            0,
            0,
            expect.any(Number),
            SpanMapFeature.None,
          ],
        ],
        text: `import type {QueryResponse} from "./postBySlug.groq";\n\ndeclare global {\n  interface SanityQueries {\n    ${JSON.stringify(content)}: QueryResponse;\n  }\n}\n\n`,
      },
    ])
    // `title` and `slug` are mapped to the query, character for character.
    const mapped = transformed.mappings?.map(([start, length, from, fromLength]) => [
      transformed.text.slice(start, start + length),
      content.slice(from, from + fromLength),
    ])
    expect(mapped).toEqual(
      expect.arrayContaining([
        ['title', 'title'],
        ['slug', 'slug'],
      ]),
    )
    await expect(call('closeProject', {projectHandle})).resolves.toBeNull()
    await expect(call('nope', {})).rejects.toMatchObject({code: -32_601})
  })

  test('reports positions in utf-16 when the host offers it, and in utf-8 otherwise', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    // The syntax error is after the emoji: two UTF-16 code units, four UTF-8 bytes.
    const content = '*[_type == "\u{1F984}"]{title'
    const failure = async (positionEncodings: string[]) => {
      const {open, transform} = await startMapper(positionEncodings)
      await open({configFileName: join(dir, 'tsconfig.json'), options: {schema: './schema.json'}})
      const {diagnostics} = await transform({content, fileName: join(dir, 'bad.groq')})
      return diagnostics?.[0]?.start
    }
    const utf16 = (await failure(['utf-16']))!
    expect(utf16).toBeGreaterThan(content.indexOf('\u{1F984}'))
    expect(await failure(['utf-8'])).toBe(Buffer.byteLength(content.slice(0, utf16)))

    await expect(
      connectMapper().call('initialize', {positionEncodings: ['utf-32']}),
    ).rejects.toMatchObject({
      code: -32_602,
    })
  })

  test('stops a request TypeScript cancels', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const {connection, open} = await startMapper()
    await open({configFileName: join(dir, 'tsconfig.json'), options: {schema: './schema.json'}})
    const params = {content: '*[_type == "post"]{title}', fileName: join(dir, 'posts.groq')}
    const cancelled = await connection.request(
      'transform',
      {...params, projectHandle: 'p'},
      {cancel: true},
    )
    expect(cancelled.error?.message).toMatch(/aborted/)
    const reopened = await connection.request(
      'openProject',
      {compilerOptions: {}, configFileName: join(dir, 'tsconfig.json'), projectHandle: 'q'},
      {cancel: true},
    )
    expect(reopened.error?.message).toMatch(/aborted/)
    // The connection keeps serving.
    expect((await connection.request('transform', {...params, projectHandle: 'p'})).result).toEqual(
      expect.objectContaining({extension: '.ts'}),
    )
  })

  test('reports an entry without options against the entry, and types nothing until it has them', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
    })
    expect(opened.optionDiagnostics).toEqual([
      {code: 1, messageText: expect.stringContaining('Set "schema"'), path: []},
    ])
    expect(opened.watchedFiles).toEqual([])

    const transformed = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'posts.groq'),
    })
    expect(transformed.diagnostics).toEqual([
      expect.objectContaining({
        code: GroqFileDiagnosticCode.SchemaUnavailable,
        messageText: expect.stringContaining('No schema is configured'),
      }),
    ])
    expect(transformed.text).toContain('export type QueryResponse = unknown;')
    expect(transformed.text).toContain('export default query;')
  })

  test('changes the config identity when a schema changes', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const mapper = await startMapper()
    const open = async () =>
      await mapper.open({
        configFileName: join(dir, 'tsconfig.json'),
        options: {schema: './schema.json'},
      })
    const before = (await open()).configIdentity
    expect((await open()).configIdentity).toBe(before)
    await writeFile(join(dir, 'schema.json'), '[]')
    expect((await open()).configIdentity).not.toBe(before)
  })

  test('returns a module and a diagnostic for a file it cannot type', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const mapper = await startMapper()
    await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {schema: './schema.json'},
    })

    const transformed = await mapper.transform({
      content: '*[',
      fileName: join(dir, 'bad.groq'),
    })
    expect(transformed.diagnostics).toEqual([
      expect.objectContaining({code: GroqFileDiagnosticCode.SyntaxError, start: 1}),
    ])
    expect(transformed.text).toContain('export default query;')
    expect(transformed.supplemental).toBeUndefined()

    const empty = await mapper.transform({
      content: '   \n',
      fileName: join(dir, 'empty.groq'),
    })
    expect(empty.diagnostics).toEqual([
      expect.objectContaining({code: GroqFileDiagnosticCode.EmptyFile}),
    ])
    expect(empty.supplemental).toBeUndefined()
  })

  test('reports a missing schema file on every file, and keeps the imports resolving', async () => {
    const dir = await project()
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {schema: './schema.json'},
    })
    expect(opened.optionDiagnostics).toBeUndefined()
    // Watched while missing, so that `sanity schema extract` reopens the project.
    expect(opened.watchedFiles).toEqual([join(dir, 'schema.json')])

    const transformed = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'posts.groq'),
    })
    expect(transformed.diagnostics).toEqual([
      {
        code: GroqFileDiagnosticCode.SchemaUnavailable,
        length: 1,
        messageText: `No schema file at ${join(dir, 'schema.json')}. Run "sanity schema extract" to create it.`,
        start: 0,
      },
    ])
    expect(transformed.text).toContain('// No schema file at')
    expect(transformed.text).toContain('export type QueryResponse = unknown;')
    expect(transformed.text).toContain('export type QueryParams = Record<string, unknown>;')
    expect(transformed.text).toContain('export default query;')
    expect(transformed.supplemental).toBeUndefined()
  })

  test('reports malformed options at their path and still opens the project', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {schema: './schema.json', schemas: [{include: 'src/shop'}], typo: true},
    })
    expect(opened.optionDiagnostics).toEqual([
      {code: 1, messageText: expect.stringContaining('typo'), path: ['typo']},
      {code: 1, messageText: expect.stringContaining('schema'), path: ['schemas', 0, 'schema']},
    ])
    expect(opened.watchedFiles).toEqual([join(dir, 'schema.json')])

    const transformed = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'src', 'shop', 'posts.groq'),
    })
    expect(transformed.diagnostics).toBeUndefined()
    expect(transformed.text).toContain('title: string | null;')
  })

  test('types each folder against its own schema with `schemas`', async () => {
    const dir = await project({
      'blog/schema.json': await readFile(SCHEMA, 'utf8'),
      'shop/schema.json': SHOP_SCHEMA,
    })
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {
        schemas: [
          {include: 'blog', schema: 'blog/schema.json'},
          {include: ['shop', 'extra'], schema: './shop/schema.json'},
        ],
      },
      projectHandle: 'multi',
    })
    expect(opened.optionDiagnostics).toBeUndefined()
    expect(opened.watchedFiles).toEqual([
      join(dir, 'blog', 'schema.json'),
      join(dir, 'shop', 'schema.json'),
    ])

    const typed = async (file: string, content: string) =>
      await mapper.transform({
        content,
        fileName: join(dir, file),
        projectHandle: 'multi',
      })

    const posts = await typed('blog/queries/posts.groq', '*[_type == "post"]{title, role}')
    expect(posts.diagnostics).toBeUndefined()
    expect(posts.text).toContain('role: "admin" | "member" | null;')
    expect(posts.text).toContain('// Schema: blog/schema.json')

    const products = await typed('shop/products.groq', '*[_type == "product"]{sku, price}')
    expect(products.diagnostics).toBeUndefined()
    expect(products.text).toContain('sku: string;')
    expect(products.text).toContain('price: number;')
    expect(products.text).toContain('// Schema: shop/schema.json')

    const extra = await typed('extra/products.groq', '*[_type == "product"]{sku}')
    expect(extra.text).toContain('sku: string;')

    // The blog schema has no product type.
    const crossed = await typed('blog/products.groq', '*[_type == "product"]{sku}')
    expect(crossed.text).toContain('export type QueryResponse = Array<never>;')

    // Outside every folder, with no `schema` for the rest.
    const outside = await typed('posts.groq', '*[_type == "post"]{title}')
    expect(outside.diagnostics?.[0]?.messageText).toBe(
      'This file is outside every "schemas" folder, and no "schema" is set for the rest.',
    )
    expect(outside.text).toContain('export type QueryResponse = unknown;')
  })

  test('needs absolute paths for a project without a tsconfig', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const mapper = await startMapper()

    const relative = await mapper.open({
      configFileName: '',
      options: {schema: 'schema.json'},
      projectHandle: 'relative',
    })
    expect(relative.watchedFiles).toEqual([])
    const untyped = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'posts.groq'),
      projectHandle: 'relative',
    })
    expect(untyped.diagnostics?.[0]?.messageText).toContain('must be an absolute path')
    expect(untyped.text).toContain('// Source: posts.groq')

    const absolute = await mapper.open({
      configFileName: '',
      options: {schema: join(dir, 'schema.json')},
      projectHandle: 'absolute',
    })
    expect(absolute.watchedFiles).toEqual([join(dir, 'schema.json')])
    const typed = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'posts.groq'),
      projectHandle: 'absolute',
    })
    expect(typed.diagnostics).toBeUndefined()
    expect(typed.text).toContain('title: string | null;')
  })

  test('types the query with the custom functions it calls prepended as written, and watches their files', async () => {
    const authorFn = 'fn author::name($author) =\n  $author->{ name }; // the name\n'
    const postFn = 'fn post::card($post) = $post{title, "author": author::name(author)};\n'
    const dir = await project({
      'groq/author.groq': authorFn,
      'groq/post.groq': postFn,
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    const open = async (projectHandle = 'p') =>
      await mapper.open({
        configFileName: join(dir, 'tsconfig.json'),
        options: {functions: 'groq/*.groq', schema: './schema.json'},
        projectHandle,
      })
    const opened = await open()
    expect(opened.optionDiagnostics).toBeUndefined()
    expect(opened.watchedFiles).toEqual([
      join(dir, 'schema.json'),
      join(dir, 'groq', 'author.groq'),
      join(dir, 'groq', 'post.groq'),
    ])

    const content = '*[_type == "post"]{"card": post::card(@)}\n'
    const transformed = await mapper.transform({
      content,
      fileName: join(dir, 'cards.groq'),
    })
    expect(transformed.diagnostics).toBeUndefined()
    const query = `fn author::name($author) =\n  $author->{ name };\n${postFn.trimEnd()}\n${content}`
    expect(transformed.text).toContain(literal(query))
    expect(transformed.supplemental?.[0]?.text).toContain(
      `${JSON.stringify(query)}: QueryResponse;`,
    )
    expect(transformed.text).toMatch(
      /card: \{\s*title: string \| null;\s*author: \{\s*name: string \| null;\s*\} \| null;\s*\};/,
    )

    const plain = await mapper.transform({
      content: '*[_type == "post"]{title}\n',
      fileName: join(dir, 'titles.groq'),
    })
    expect(plain.text).toContain(literal('*[_type == "post"]{title}\n'))
    expect(transformed.text).toContain(' *   $author->{ name };')

    const before = opened.configIdentity
    await writeFile(
      join(dir, 'groq', 'author.groq'),
      'fn author::name($author) = $author->{name, slug};\n',
    )
    expect((await open()).configIdentity).not.toBe(before)
  })

  test('types the file as written, whatever minify says', async () => {
    const dir = await project({'schema.json': await readFile(SCHEMA, 'utf8')})
    const content = '// Posts\n*[_type == "post"] {\n  title\n}\n'
    const typed = async (options: Record<string, unknown>) => {
      const mapper = await startMapper()
      await mapper.open({
        configFileName: join(dir, 'tsconfig.json'),
        options: {...options, schema: './schema.json'},
      })
      const transformed = await mapper.transform({
        content,
        fileName: join(dir, 'posts.groq'),
      })
      expect(transformed.diagnostics).toBeUndefined()
      expect(transformed.text).toContain('title: string | null;')
      expect(transformed.supplemental?.[0]?.text).toContain(
        `${JSON.stringify(content)}: QueryResponse;`,
      )
      return transformed.text
    }
    const asWritten = literal(content)
    const texts = await Promise.all(
      [
        {},
        {minify: true},
        {minify: false},
        {minify: {comments: false}},
        {minify: {comments: true}},
      ].map((options) => typed(options)),
    )
    for (const text of texts) expect(text).toContain(asWritten)
  })

  test('reports unusable functions files against the option, and still types the queries', async () => {
    const dir = await project({
      'a.groq': 'fn post::card($post) = $post{title};\n',
      'b.groq': 'fn post::card($post) = $post{slug};\n',
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {functions: ['missing.groq', 'a.groq', 'b.groq'], schema: './schema.json'},
    })
    expect(opened.optionDiagnostics).toEqual([
      {
        code: 1,
        messageText: `No functions file at ${join(dir, 'missing.groq')}.`,
        path: ['functions', 0],
      },
      {
        code: 1,
        messageText: expect.stringContaining('post::card is defined twice'),
        path: ['functions', 2],
      },
    ])
    expect(opened.watchedFiles).toContain(join(dir, 'missing.groq'))

    const transformed = await mapper.transform({
      content: '*[_type == "post"]{"card": post::card(@)}',
      fileName: join(dir, 'cards.groq'),
    })
    expect(transformed.diagnostics).toBeUndefined()
    expect(transformed.text).toMatch(/card: \{\s*title: string \| null;\s*\};/)

    // TypeScript hides option diagnostics while a file has errors, so a failing query repeats them.
    const failing = await mapper.transform({
      content: '*[_type == "post"]{"card": post::missing(@)}',
      fileName: join(dir, 'unknownCall.groq'),
    })
    // Both are reported at the call that fails.
    const at = {length: 'post::missing'.length, start: '*[_type == "post"]{"card": '.length}
    expect(failing.diagnostics).toEqual([
      // The duplicate definition leaves no `post::` function usable.
      {code: GroqFileDiagnosticCode.SyntaxError, messageText: 'Undefined namespace: post', ...at},
      {
        code: GroqFileDiagnosticCode.FunctionsUnavailable,
        messageText: `The custom GROQ functions cannot all be used:\n- No functions file at ${join(dir, 'missing.groq')}.\n- ${opened.optionDiagnostics?.[1]?.messageText}`,
        ...at,
      },
    ])
  })

  test('emits an empty module with no diagnostics or SanityQueries entry for function-only .groq files', async () => {
    const fnContent = 'fn image::withAlt($img) = $img{asset, alt};\n'
    const dir = await project({
      'lib/configured.groq': fnContent,
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {
        functions: 'lib/configured.groq',
        schemas: [{include: 'queries', schema: './schema.json'}],
      },
    })

    // Both a configured functions file and a standalone function-only file outside `schemas`
    // produce a clean empty module rather than `groq2` or `SchemaUnavailable`.
    await Promise.all(
      ['lib/configured.groq', 'lib/standalone.groq'].map(async (file) => {
        const transformed = await mapper.transform({
          content: fnContent,
          fileName: join(dir, file),
        })
        expect(transformed).toEqual({
          extension: '.ts',
          text: `// Source: ${file}\nexport type {};\n\n`,
        })
      }),
    )

    // A file that defines a local function AND runs a query is still typed as a query.
    const withQuery = await mapper.transform({
      content: `${fnContent}*[_type == "post"]{title}\n`,
      fileName: join(dir, 'queries', 'posts.groq'),
    })
    expect(withQuery.diagnostics).toBeUndefined()
    expect(withQuery.text).toContain('title: string | null;')
    expect(withQuery.supplemental).toHaveLength(1)
  })

  test('keeps typing a query that a functions glob matches, while reporting the option', async () => {
    const dir = await project({
      'lib/posts.groq': '*[_type == "post"]{title}\n',
      'lib/helpers.groq': 'fn post::card($post) = $post{slug};\n',
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {functions: 'lib/*.groq', schema: './schema.json'},
    })
    expect(opened.optionDiagnostics).toEqual([
      {
        code: 1,
        messageText: expect.stringContaining(join(dir, 'lib', 'posts.groq')),
        path: ['functions'],
      },
    ])

    const transformed = await mapper.transform({
      content: '*[_type == "post"]{title}\n',
      fileName: join(dir, 'lib', 'posts.groq'),
    })
    expect(transformed.text).toContain('title: string | null;')
    expect(transformed.supplemental).toHaveLength(1)
  })

  test('keeps a syntax error in a query that a functions glob matches', async () => {
    const brokenQuery = '*[_type == ]{title}\n'
    const dir = await project({
      'lib/broken.groq': brokenQuery,
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {functions: 'lib/*.groq', schema: './schema.json'},
    })

    const transformed = await mapper.transform({
      content: brokenQuery,
      fileName: join(dir, 'lib', 'broken.groq'),
    })
    expect(transformed.diagnostics).toEqual(
      expect.arrayContaining([expect.objectContaining({code: GroqFileDiagnosticCode.SyntaxError})]),
    )
    expect(transformed.text).not.toContain('export type {};')
  })

  test('emits an empty module with no diagnostics for a configured functions file with a broken definition', async () => {
    const brokenContent = 'fn post::card($post) = $post{slug}\n'
    const dir = await project({
      'lib/broken.groq': brokenContent,
      'schema.json': await readFile(SCHEMA, 'utf8'),
    })
    const mapper = await startMapper()
    const opened = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {functions: 'lib/broken.groq', schema: './schema.json'},
    })
    expect(opened.optionDiagnostics).toEqual([
      {
        code: 1,
        messageText: expect.stringContaining('has no ";" to end it'),
        path: ['functions'],
      },
    ])

    const transformed = await mapper.transform({
      content: brokenContent,
      fileName: join(dir, 'lib', 'broken.groq'),
    })
    expect(transformed).toEqual({
      extension: '.ts',
      text: '// Source: lib/broken.groq\nexport type {};\n\n',
    })
  })

  test('skips SanityQueries supplemental output when overloadClientMethods is false, and updates configIdentity', async () => {
    const dir = await project({
      'blog/schema.json': await readFile(SCHEMA, 'utf8'),
      'shop/schema.json': SHOP_SCHEMA,
    })
    const mapper = await startMapper()
    const on = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {schema: './blog/schema.json'},
      projectHandle: 'toggle',
    })
    const off = await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {overloadClientMethods: false, schema: './blog/schema.json'},
      projectHandle: 'toggle',
    })
    expect(off.configIdentity).not.toBe(on.configIdentity)
    const untagged = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'posts.groq'),
      projectHandle: 'toggle',
    })
    expect(untagged.text).toContain('title: string | null;')
    expect(untagged.supplemental).toBeUndefined()

    // A `schemas` entry overrides the top-level setting for its folder.
    await mapper.open({
      configFileName: join(dir, 'tsconfig.json'),
      options: {
        overloadClientMethods: false,
        schemas: [
          {include: 'blog', overloadClientMethods: true, schema: './blog/schema.json'},
          {include: 'shop', schema: './shop/schema.json'},
        ],
      },
      projectHandle: 'scoped',
    })
    const blog = await mapper.transform({
      content: '*[_type == "post"]{title}',
      fileName: join(dir, 'blog', 'posts.groq'),
      projectHandle: 'scoped',
    })
    expect(blog.supplemental).toHaveLength(1)
    const shop = await mapper.transform({
      content: '*[_type == "product"]{sku}',
      fileName: join(dir, 'shop', 'products.groq'),
      projectHandle: 'scoped',
    })
    expect(shop.supplemental).toBeUndefined()
  })

  test('fails requests before initialize, and for a project it never opened', async () => {
    await expect(
      connectMapper().call('openProject', {
        compilerOptions: {},
        configFileName: '',
        projectHandle: 'p',
      }),
    ).rejects.toMatchObject({code: -32_600})

    const mapper = await startMapper()
    await expect(
      mapper.transform({content: '*', fileName: 'x.groq', projectHandle: 'never-opened'}),
    ).rejects.toMatchObject({code: -32_602, message: 'Unknown project handle "never-opened"'})
    await expect(
      mapper.call('closeProject', {projectHandle: 'never-opened'}),
    ).rejects.toMatchObject({
      code: -32_602,
    })
  })
})
