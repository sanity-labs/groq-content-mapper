import * as fc from 'fast-check'
import {encodedLength, type PositionEncoding, SpanMapKind} from 'ts-content-mapper'
import {expect, test} from 'vitest'

import {generateGroqModule} from '../groqModule.js'
import {FUZZ_TIMEOUT, fuzzOptions, schema} from './fuzz/fuzz.js'
import {groqQuery, mangledQuery} from './fuzz/groqArbitraries.js'
import {sliceEncoded} from './mappingMarkdown.js'

/** A file's content: a query, often with characters that differ in UTF-8 and UTF-16 around it. */
const content = fc
  .tuple(
    fc.constantFrom('', '// \u{1F984}\n', '// caf\u00e9\n'),
    fc.oneof(groqQuery, mangledQuery, fc.string({unit: 'grapheme'})),
    fc.constantFrom('', '\n', '\n// \u{1F984}'),
  )
  .map((parts) => parts.join(''))

test(
  'maps every module with spans TypeScript accepts, in either position encoding',
  async () => {
    await fc.assert(
      fc.property(
        content,
        fc.constantFrom<PositionEncoding>('utf-8', 'utf-16'),
        (text, positionEncoding) => {
          const {code, diagnostics, mappings} = generateGroqModule({
            content: text,
            filename: '/project/query.groq',
            positionEncoding,
            root: '/project',
            schema,
          })
          const codeLength = encodedLength(code, positionEncoding)
          const textLength = encodedLength(text, positionEncoding)
          let mappedTo = 0
          for (const [start, length, from, fromLength, kind] of mappings) {
            // In order, apart, and within both texts.
            expect(start).toBeGreaterThanOrEqual(mappedTo)
            mappedTo = start + length
            expect(mappedTo).toBeLessThanOrEqual(codeLength)
            expect(from).toBeGreaterThanOrEqual(0)
            expect(from + fromLength).toBeLessThanOrEqual(textLength)
            if (kind === SpanMapKind.Verbatim) {
              expect(sliceEncoded(code, start, length, positionEncoding)).toBe(
                sliceEncoded(text, from, fromLength, positionEncoding),
              )
            }
          }
          for (const {length, start} of diagnostics) {
            expect(start).toBeGreaterThanOrEqual(0)
            expect(start + length).toBeLessThanOrEqual(textLength)
          }
        },
      ),
      fuzzOptions(300),
    )
  },
  FUZZ_TIMEOUT,
)
