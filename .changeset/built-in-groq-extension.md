---
'@sanity-labs/groq-content-mapper': minor
---

Declare `.groq` in the package's `typescript.contentMapper` manifest, so a `tsconfig.json` entry needs only `package` and `options`: `{"package": "@sanity-labs/groq-content-mapper", "options": {"schema": "./schema.json"}}`. An `extensions` array in the entry still replaces the default. Type a `.groq` file as a `.ts` module instead of `.mts`, so it takes the format of its package: a CommonJS package no longer fails with TS18125 on every `.groq` file, and no longer needs `"type": "module"`. In an ES module package nothing changes.
