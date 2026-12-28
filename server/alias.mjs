/*
 * Teaches Node the `@/` alias of the imports of `src/`, which Vite, TypeScript
 * and the browser code share (docs/architecture.md). Every file that runs in
 * Node (the server, a tool, a script) imports `src/` through `@/` too, so one
 * that does starts with it:
 *
 *   node --import ./server/alias.mjs server/main.ts
 */
import { register } from "node:module"

register("./alias-hooks.mjs", import.meta.url)
