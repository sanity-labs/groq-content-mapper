import {PassThrough} from 'node:stream'

import {runContentMapper} from 'ts-content-mapper'

import {groqContentMapper} from '../contentMapper.js'

/** A JSON-RPC response: `result` or `error`. */
interface Reply {
  error?: {code: number; message: string}
  id?: number | string | null
  result?: unknown
}

/** `groqContentMapper` served over in-memory streams, as TypeScript 7.1 serves it over stdio. */
export interface MapperConnection {
  /** Stops serving. Requests still pending are never answered. */
  dispose: () => void
  /**
   * Answers that came back for no request this connection sent, such as the error for a
   * message that was not JSON.
   */
  unmatched: Reply[]
  /** Sends a request and resolves with its reply. With `cancel`, cancels it in the same write. */
  request: (method: string, params?: unknown, options?: {cancel?: boolean}) => Promise<Reply>
  /** Sends `bytes` as they are. */
  write: (bytes: Buffer) => void
}

/** `message` with the `Content-Length` header the protocol frames each message with. */
export function frame(message: unknown): Buffer {
  const body = Buffer.from(JSON.stringify(message))
  return Buffer.concat([Buffer.from(`Content-Length: ${body.length}\r\n\r\n`), body])
}

export function connect(): MapperConnection {
  const input = new PassThrough()
  const output = new PassThrough()
  const running = runContentMapper(groqContentMapper, {input, output})
  const pending = new Map<number, (reply: Reply) => void>()
  const unmatched: Reply[] = []
  let buffer = Buffer.alloc(0)
  let lastId = 0
  output.on('data', (chunk: Buffer) => {
    buffer = Buffer.concat([buffer, chunk])
    for (;;) {
      const headerEnd = buffer.indexOf('\r\n\r\n')
      if (headerEnd < 0) return
      const length = Number(
        /Content-Length: (\d+)/i.exec(buffer.toString('latin1', 0, headerEnd))![1],
      )
      if (buffer.length < headerEnd + 4 + length) return
      const reply = JSON.parse(
        buffer.toString('utf8', headerEnd + 4, headerEnd + 4 + length),
      ) as Reply
      buffer = buffer.subarray(headerEnd + 4 + length)
      const resolve = typeof reply.id === 'number' ? pending.get(reply.id) : undefined
      if (resolve) {
        pending.delete(reply.id as number)
        resolve(reply)
      } else {
        unmatched.push(reply)
      }
    }
  })
  return {
    dispose: () => running.dispose(),
    request: (method, params, {cancel = false} = {}) =>
      new Promise((resolve) => {
        const id = ++lastId
        pending.set(id, resolve)
        const request = frame({id, jsonrpc: '2.0', method, params})
        const cancelled = frame({jsonrpc: '2.0', method: '$/cancelRequest', params: {id}})
        input.write(cancel ? Buffer.concat([request, cancelled]) : request)
      }),
    unmatched,
    write: (bytes) => input.write(bytes),
  }
}
