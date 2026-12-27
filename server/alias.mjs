/*
 * Teaches Node the `@/` alias of the imports of `src/`, which Vite, TypeScript
 * and the browser code share (docs/architecture.md). The server starts with it,
 * and so does a tool that reaches `src/`:
 *
 *   node --import ./server/alias.mjs server/main.ts
 */
import { register } from 'node:module'

register('./alias-hooks.mjs', import.meta.url)
