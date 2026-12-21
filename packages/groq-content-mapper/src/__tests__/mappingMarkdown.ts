import {
  type ContentMapperDiagnostic,
  type PositionEncoding,
  SpanMapFeature,
  SpanMapKind,
  type SpanMapping,
} from 'ts-content-mapper'

const FEATURES = Object.entries(SpanMapFeature).filter(
  ([name]) => name !== 'None' && name !== 'All',
)

/** `text` from `start` for `length`, both counted in `encoding`. */
export function sliceEncoded(
  text: string,
  start: number,
  length: number,
  encoding: PositionEncoding,
): string {
  if (encoding === 'utf-16') return text.slice(start, start + length)
  return Buffer.from(text)
    .subarray(start, start + length)
    .toString('utf8')
}

/**
 * A transform result as markdown, in the format of `transformResultToMarkdown` from
 * `content-mapper-test-utils`: the text, each verbatim mapping as a block of the text it maps,
 * the atom and alias mappings as tables, and the diagnostics. Throws if a verbatim mapping
 * spans different text in the original and the output.
 */
export function transformResultToMarkdown(
  original: string,
  result: {diagnostics?: ContentMapperDiagnostic[]; mappings?: SpanMapping[]; text: string},
  encoding: PositionEncoding = 'utf-16',
): string {
  const {diagnostics = [], mappings = [], text} = result
  const sections = [`## Text\n\n${fenced(text, 'ts')}`]
  const verbatim = mappings.filter(([, , , , kind]) => kind === SpanMapKind.Verbatim)
  if (verbatim.length > 0) {
    const blocks = verbatim.map(([start, length, from, fromLength, , features]) => {
      const generated = sliceEncoded(text, start, length, encoding)
      const written = sliceEncoded(original, from, fromLength, encoding)
      if (generated !== written) {
        throw new Error(
          `Verbatim mapping of ${JSON.stringify(generated)} to ${JSON.stringify(written)}`,
        )
      }
      return fenced(
        generated,
        `ts ${start}-${length} ${from}-${fromLength} ${featureNames(features).join(' ')}`,
      )
    })
    sections.push(`## Verbatim mappings\n\n${blocks.join('\n\n')}`)
  }
  for (const [kind, title] of [
    [SpanMapKind.Atom, 'Atom mappings'],
    [SpanMapKind.Alias, 'Alias mappings'],
  ] as const) {
    const ofKind = mappings.filter((mapping) => mapping[4] === kind)
    if (ofKind.length > 0)
      sections.push(`## ${title}\n\n${table(original, text, ofKind, encoding)}`)
  }
  if (diagnostics.length > 0) {
    const items = diagnostics.map(
      ({length, messageText, start}) => `- \`${start}:${length}\`: ${code(messageText)}`,
    )
    sections.push(`## Diagnostics\n\n${items.join('\n')}`)
  }
  return `${sections.join('\n\n')}\n`
}

/** The features a mapping has, or `All` and those it lacks when it has most of them. */
function featureNames(features: number = SpanMapFeature.All): string[] {
  const has = FEATURES.filter(([, bit]) => (features & bit) !== 0).map(([name]) => name)
  if (has.length <= FEATURES.length / 2) return has
  return [
    'All',
    ...FEATURES.filter(([, bit]) => (features & bit) === 0).map(([name]) => `-${name}`),
  ]
}

function table(
  original: string,
  text: string,
  mappings: SpanMapping[],
  encoding: PositionEncoding,
): string {
  const used = FEATURES.filter(([, bit]) =>
    mappings.some(([, , , , , features = SpanMapFeature.All]) => (features & bit) !== 0),
  )
  const rows = [
    ['Original', '', 'Virtual', '', ...used.map(([name]) => name)],
    ['---', '--:', '---', '--:', ...used.map(() => ':-:')],
    ...mappings.map(([start, length, from, fromLength, , features = SpanMapFeature.All]) => [
      code(sliceEncoded(original, from, fromLength, encoding)),
      String(from),
      code(sliceEncoded(text, start, length, encoding)),
      String(start),
      ...used.map(([, bit]) => ((features & bit) === 0 ? '' : '✓')),
    ]),
  ]
  return rows.map((row) => `| ${row.join(' | ')} |`).join('\n')
}

/** `value` as inline code, on one line, safe in a table cell. Nothing for an empty string. */
function code(value: string): string {
  if (value === '') return ''
  const escaped = value.replaceAll('\n', '⏎').replaceAll('|', '\\|')
  const fence = '`'.repeat(longestBacktickRun(escaped) + 1)
  const padding = escaped.startsWith('`') || escaped.endsWith('`') ? ' ' : ''
  return `${fence}${padding}${escaped}${padding}${fence}`
}

function fenced(value: string, info: string): string {
  const fence = '`'.repeat(Math.max(3, longestBacktickRun(value) + 1))
  return `${fence}${info}\n${value.replace(/\n$/, '')}\n${fence}`
}

function longestBacktickRun(value: string): number {
  return Math.max(0, ...(value.match(/`+/g) ?? []).map((run) => run.length))
}
