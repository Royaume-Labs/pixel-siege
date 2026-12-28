/*
 * Formats the files of the repository, or only those given:
 *
 *   node scripts/format.ts --write|--check|--dry-run [files...]
 *
 * TypeScript follows `format-style.ts`, everything else plain Prettier.
 */
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import { relative, resolve } from "node:path"
import * as prettier from "prettier"
import { createProjectStylePlugin, projectFormattingOptions } from "./format-style.ts"

const MODES = ["--check", "--write", "--dry-run"]
const modes = process.argv.filter((argument) => MODES.includes(argument))
const requested = process.argv.slice(2).filter((argument) => !MODES.includes(argument))

if (modes.length !== 1) {
  process.stderr.write("Use exactly one formatting mode: --check, --write, or --dry-run.\n")
  process.exit(1)
}

const [mode] = modes

const listed = () => execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\0")

const files = (requested.length > 0 ? requested : listed())
  .filter((file) => file && existsSync(file))
  .map((file) => relative(process.cwd(), resolve(file)).replaceAll("\\", "/"))

const plugin = createProjectStylePlugin()
const changed: string[] = []

for (const file of files) {
  const { ignored, inferredParser } = await prettier.getFileInfo(file, { ignorePath: ".prettierignore" })

  if (ignored || !inferredParser) continue

  const source = await readFile(file, "utf8")

  const plugins = inferredParser === "typescript" ? [plugin] : []
  const formatted = await prettier.format(source, { ...projectFormattingOptions, filepath: file, plugins }).catch((error: Error) => {
    // The stack would print the whole parser.
    process.stderr.write(`${file}: ${error.message}\n`)
    process.exit(1)
  })

  if (source === formatted) continue

  changed.push(file)
  if (mode === "--write") await writeFile(file, formatted, "utf8")
}

const count = `${changed.length} file(s)`
const list = changed.map((file) => `${file}\n`).join("")

if (mode === "--write") {
  process.stdout.write(`Formatted ${count}.\n`)
} else if (mode === "--dry-run") {
  process.stdout.write(`${count} would be formatted.\n${list}`)
} else if (changed.length > 0) {
  process.stderr.write(`Formatting issues found in ${count}:\n${list}`)
  process.exit(1)
} else {
  process.stdout.write("Every file follows the formatting style.\n")
}
