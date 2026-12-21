import {createHash} from 'node:crypto'
import {dirname} from 'node:path'

import {
  type ContentMapperDefinition,
  type OptionDiagnostic,
  type VirtualExtension,
} from 'ts-content-mapper'

import {isGroqFunctionsFile, withGroqFunctions} from './functions.js'
import {
  generateGroqModule,
  GroqFileDiagnosticCode,
  renderGroqModule,
  renderSanityQueriesSupplemental,
} from './groqModule.js'
import {encodeSpan, normalizePrintablePath} from './helpers.js'
import {
  parseGroqFilesOptions,
  type ResolvedGroqFiles,
  resolveGroqFiles,
  schemaFor,
} from './schemas.js'

/**
 * The source TypeScript shows for the mapper's diagnostics, as in `error groq2`.
 * @beta
 */
export const DIAGNOSTIC_SOURCE = 'groq'

/** The code of every option diagnostic: the message says what is wrong. */
const INVALID_OPTION = 1

/**
 * `.ts`: the module takes the format of the nearest package.json, as the `.d.groq.ts` declaration
 * TypeScript checks it against does. A fixed `.mts` or `.cts` fails with TS18125 in a package of
 * the other format.
 */
const VIRTUAL_EXTENSION: VirtualExtension = '.ts'

/**
 * A TypeScript 7.1 content mapper that types `.groq` files from their live content, so
 * `import query from './posts.groq'` is typed with nothing generated to disk. TypeScript
 * starts it from the `typescript.contentMapper` field of this package's `package.json` when a
 * `tsconfig.json` registers it:
 *
 * ```jsonc
 * {
 *   "contentMappers": [
 *     {"package": "@sanity-labs/groq-content-mapper", "options": {"schema": "./schema.json"}}
 *   ]
 * }
 * ```
 *
 * That field declares `.groq` as the extension it handles; an `extensions` array in the entry
 * replaces it. The tsconfig is the only place the mapper is configured. `options` is a
 * `GroqFilesOptions` object: `schema`, the file `sanity schema extract` writes, or `schemas`,
 * one such file per folder for a codebase that queries more than one project or dataset. The
 * mapper declares `dynamicConfig`, so every schema is watched and the project is reopened when
 * one changes.
 *
 * Pass it to `runContentMapper` from `ts-content-mapper`, which serves any number of projects
 * over stdio, each under the handle TypeScript assigns it.
 * @beta
 */
export const groqContentMapper: ContentMapperDefinition<unknown, ResolvedGroqFiles> = {
  diagnosticSource: DIAGNOSTIC_SOURCE,

  async openProject({configFileName, options}, {signal}) {
    signal.throwIfAborted()
    // The protocol sends "" for a project without a tsconfig. The host starts this process in
    // the package directory, so without one only absolute paths in the options are usable.
    const root = configFileName === '' ? undefined : dirname(configFileName)
    const parsed = parseGroqFilesOptions(options)
    const resolved = await resolveGroqFiles({options: parsed.options, root, signal})
    const optionDiagnostics = [...parsed.issues, ...resolved.functions.issues].map(
      ({message, path}): OptionDiagnostic => ({code: INVALID_OPTION, messageText: message, path}),
    )

    // Every schema's and functions file's path, options and content: a change reopens the project.
    const identity = createHash('sha256')
    for (const located of [resolved.fallback, ...resolved.scopes]) {
      identity.update(`${located?.schemaPath ?? ''}\0${located?.overloadClientMethods ?? true}\0`)
      identity.update(located?.bytes ?? 'missing')
      identity.update('\0')
    }
    for (const [file, text] of resolved.functions.files) {
      identity.update(`${file}\0${text ?? 'missing'}\0`)
    }
    return {
      configIdentity: identity.digest('hex'),
      ...(optionDiagnostics.length > 0 ? {optionDiagnostics} : {}),
      project: resolved,
      watchedFiles: resolved.watchedFiles,
    }
  },

  transform({content, fileName}, {positionEncoding, project: resolved, signal}) {
    signal.throwIfAborted()
    const root = resolved.root ?? dirname(fileName)
    if (isGroqFunctionsFile(fileName, content, resolved.functions)) {
      return {
        extension: VIRTUAL_EXTENSION,
        text: `// Source: ${normalizePrintablePath(root, fileName)}\nexport type {};\n\n`,
      }
    }
    const query = withGroqFunctions(content, resolved.functions.functions)
    const located = schemaFor(resolved, fileName)
    if (!located.schema) {
      const messageText = located.error ?? 'No schema is configured.'
      const {code, mappings} = renderGroqModule({
        content,
        filename: fileName,
        notes: [messageText],
        positionEncoding,
        query,
        root,
        schemaPath: located.schemaPath,
      })
      return {
        diagnostics: [
          {
            code: GroqFileDiagnosticCode.SchemaUnavailable,
            messageText,
            ...encodeSpan(content, 0, 1, positionEncoding),
          },
        ],
        extension: VIRTUAL_EXTENSION,
        mappings,
        text: code,
      }
    }

    const {code, diagnostics, mappings} = generateGroqModule({
      content,
      filename: fileName,
      positionEncoding,
      query,
      root,
      schema: located.schema,
      schemaPath: located.schemaPath,
    })
    // TypeScript shows option diagnostics only while no file has errors, so a query that fails
    // also says what is wrong with the functions files, where it fails.
    const functionIssues = resolved.functions.issues
    const [failure] = diagnostics
    if (failure && functionIssues.length > 0) {
      diagnostics.push({
        code: GroqFileDiagnosticCode.FunctionsUnavailable,
        length: failure.length,
        messageText: `The custom GROQ functions cannot all be used:\n${functionIssues.map(({message}) => `- ${message}`).join('\n')}`,
        start: failure.start,
      })
    }
    const registerSanityQueries =
      diagnostics.length === 0 && located.overloadClientMethods !== false
    return {
      ...(diagnostics.length > 0 ? {diagnostics} : {}),
      extension: VIRTUAL_EXTENSION,
      mappings,
      ...(registerSanityQueries
        ? {
            supplemental: [
              renderSanityQueriesSupplemental({
                content,
                filename: fileName,
                positionEncoding,
                query,
              }),
            ],
          }
        : {}),
      text: code,
    }
  },
}
