---
'@sanity-labs/groq-content-mapper': minor
---

Map the generated module back to the `.groq` file, so TypeScript 7.1 shows the type of a projection key or a `$` param on hover in the query, and go to definition and find references on `QueryResponse` and `QueryParams` properties lead to the keys and params that produce them. A call to an undefined custom function is reported at the call, and diagnostics use the position encoding TypeScript negotiates. The content mapper now runs on `ts-content-mapper`: the `ContentMapper` class and the `serveJsonRpc`, `JsonRpcError`, `JsonRpcErrorCode`, `JsonRpcRequest` and `ServeJsonRpcOptions` exports are replaced by `groqContentMapper`, a definition to pass to `runContentMapper`.
