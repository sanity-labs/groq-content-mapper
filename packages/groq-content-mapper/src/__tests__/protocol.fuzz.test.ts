import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

import * as fc from 'fast-check'
import {afterAll, beforeAll, describe, expect, test} from 'vitest'

import {FUZZ_TIMEOUT, fuzzOptions} from './fuzz/fuzz.js'
import {groqQuery, mangledQuery} from './fuzz/groqArbitraries.js'
import {connect, frame} from './mapperConnection.js'

let directory: string
let schemaPath: string

beforeAll(async () => {
  directory = await mkdtemp(join(tmpdir(), 'groq-content-mapper-protocol-'))
  schemaPath = join(directory, 'schema.json')
  await writeFile(
    schemaPath,
    await readFile(new URL('fixtures/schema.json', import.meta.url), 'utf8'),
  )
})

afterAll(async () => {
  await rm(directory, {force: true, recursive: true})
})

/** A request's params: usually the right shape with odd values, sometimes anything at all. */
const paramsFor = (method: string) =>
  fc
    .oneof(
      {arbitrary: fc.anything(), weight: 1},
      {
        arbitrary: fc.record(
          {
            configFileName: fc.constantFrom('', 'tsconfig.json', '/nowhere/tsconfig.json', '\0'),
            content: fc.oneof(groqQuery, mangledQuery, fc.string()),
            fileName: fc.constantFrom('', 'a.groq', '/x/(shop)/[locale]/a.groq', 'C:\\x\\a.groq'),
            options: fc.oneof(
              fc.constant({schema: 'SCHEMA'}),
              fc.constant({schemas: [{include: '/', schema: 'SCHEMA'}]}),
              fc.anything(),
            ),
            positionEncodings: fc.oneof(
              fc.constant(['utf-8', 'utf-16']),
              fc.constant(['utf-8']),
              fc.anything(),
            ),
            projectHandle: fc.constantFrom('p1', 'p2', ''),
          },
          {requiredKeys: []},
        ),
        weight: 4,
      },
    )
    .map((params) => ({method, params}))

const call = fc.oneof(
  ...['initialize', 'openProject', 'transform', 'closeProject', 'shutdown', '__proto__'].map(
    (method) => paramsFor(method),
  ),
  // A message that is no request at all.
  fc.jsonValue().map((value) => ({junk: frame(value)})),
)

describe('groqContentMapper over runContentMapper, fuzzed', () => {
  test(
    'answers every request, in order, and keeps serving',
    async () => {
      await fc.assert(
        fc.property(
          fc.boolean(),
          fc.array(call, {maxLength: 8, minLength: 1}),
          async (opened, calls) => {
            const connection = connect()
            try {
              if (opened) {
                await connection.request('initialize', {positionEncodings: ['utf-8', 'utf-16']})
                await connection.request('openProject', {
                  compilerOptions: {},
                  configFileName: join(directory, 'tsconfig.json'),
                  options: {schema: schemaPath},
                  projectHandle: 'p1',
                })
              }
              for (const sent of calls) {
                if ('junk' in sent) {
                  connection.write(sent.junk)
                  continue
                }
                const params = JSON.parse(
                  JSON.stringify(sent.params ?? null).replaceAll(
                    '"SCHEMA"',
                    JSON.stringify(schemaPath),
                  ),
                )
                // oxlint-disable-next-line no-await-in-loop -- the calls build on each other, in order
                const reply = await connection.request(sent.method, params)
                const answered = reply.error
                  ? typeof reply.error.code === 'number' && typeof reply.error.message === 'string'
                  : 'result' in reply
                expect(answered, `${sent.method} ${JSON.stringify(params)}`).toBe(true)
              }
              const initialized = await connection.request('initialize', {
                positionEncodings: ['utf-16'],
              })
              expect(initialized.result).toEqual(
                expect.objectContaining({positionEncoding: 'utf-16'}),
              )
            } finally {
              connection.dispose()
            }
          },
        ),
        fuzzOptions(200),
      )
    },
    FUZZ_TIMEOUT,
  )
})
