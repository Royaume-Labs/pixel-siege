/*
 * Teaches Node the `@/` alias of the imports of `src/`, which Vite, TypeScript
 * and the browser code share. Every file that runs in Node (the server, a
 * tool, a script) imports `src/` through `@/` too, so one that does starts
 * with it:
 *
 *   node --import ./server/alias.ts server/main.ts
 *
 * Node strips the types of this file and of its hook itself from 22.18: the
 * hook too is loaded in Node's loader thread, where the same stripping applies.
 */
import { register } from "node:module"

register("./alias-hooks.ts", import.meta.url)
