/*
 * The `resolve` hook of the alias: `@/game/data/waves` is `src/game/data/waves.ts`,
 * for every file that runs in Node (the server, a tool, a script). A specifier
 * without extension takes the extensions of the files of `src/`.
 */
import { statSync } from "node:fs"

const SRC = new URL("../src/", import.meta.url)
const SUFFIXES = ["", ".ts", ".tsx", ".json", "/index.ts"]

export async function resolve(specifier, context, nextResolve) {
  if (!specifier.startsWith("@/")) return nextResolve(specifier, context)

  for (const suffix of SUFFIXES) {
    const url = new URL(specifier.slice(2) + suffix, SRC)
    if (statSync(url, { throwIfNoEntry: false })?.isFile()) return nextResolve(url.href, context)
  }

  const error = new Error(`Cannot find '${specifier}': no file of ${SRC} matches it`)
  error.code = "ERR_MODULE_NOT_FOUND"
  throw error
}
