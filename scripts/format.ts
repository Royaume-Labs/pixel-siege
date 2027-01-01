/*
 * Formats the files of the repository, or only those given:
 *
 *   node scripts/format.ts --write|--check|--dry-run [files...] [--option value...]
 *
 * The TypeScript of the game follows `format-style.ts`; the interface and
 * everything else plain Prettier. A `--kebab-case value` pair overrides an
 * option of Prettier's, as the CI does with `--end-of-line lf` on its LF
 * checkout.
 */
import { execFileSync } from "node:child_process"
import { existsSync } from "node:fs"
import { readFile, writeFile } from "node:fs/promises"
import { relative, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import * as prettier from "prettier"
import * as tailwind from "prettier-plugin-tailwindcss"
import { createProjectStylePlugin, projectFormattingOptions } from "./format-style.ts"

const MODES = ["--check", "--write", "--dry-run"]
const arguments_ = process.argv.slice(2)
const modes = arguments_.filter((argument) => MODES.includes(argument))
const overrides: Record<string, string> = {}
const requested: string[] = []

for (let index = 0; index < arguments_.length; index += 1) {
  const argument = arguments_[index]

  if (modes.includes(argument)) continue

  if (argument.startsWith("--")) {
    const value = arguments_[index + 1]

    if (value === undefined || value.startsWith("--")) {
      process.stderr.write(`The option ${argument} needs a value.\n`)
      process.exit(1)
    }

    overrides[argument.slice(2).replaceAll(/-([a-z])/g, (_, letter: string) => letter.toUpperCase())] = value
    index += 1
    continue
  }

  requested.push(argument)
}

if (modes.length !== 1) {
  process.stderr.write("Use exactly one formatting mode: --check, --write, or --dry-run.\n")
  process.exit(1)
}

const [mode] = modes

const listed = () => execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"], { encoding: "utf8", maxBuffer: 1 << 28 }).split("\0")

const files = (requested.length > 0 ? requested : listed())
  .filter((file) => file && existsSync(file))
  .map((file) => relative(process.cwd(), resolve(file)).replaceAll("\\", "/"))

const changed: string[] = []

// `.prettierrc.json` names it from the repository: a file formatted from elsewhere finds it from here too.
const tailwindStylesheet = fileURLToPath(new URL("../src/styles/tailwind.css", import.meta.url))

/**
 * The interface came with its own layout: its files follow Prettier alone, as
 * the prototype wrote them. The game and what wraps it follow `format-style.ts`.
 */
const INTERFACE = /^(src\/(app|components|data|features|hooks|lib|types|styles)\/|src\/main\.tsx$|src\/engine\/([^/]+|three\/.*|fallbacks\/.*)$)/

for (const file of files) {
  const { ignored, inferredParser } = await prettier.getFileInfo(file, { ignorePath: ".prettierignore" })

  if (ignored || !inferredParser) continue

  const source = await readFile(file, "utf8")

  // The Tailwind plugin sorts the classes of a JSX file, the project's style lays out the code.
  const project = inferredParser === "typescript" && !INTERFACE.test(file)
  const plugins: prettier.Plugin[] =
    inferredParser === "typescript"
      ? project
        ? [createProjectStylePlugin(), tailwind as unknown as prettier.Plugin]
        : [tailwind as unknown as prettier.Plugin]
      : []
  const formatted = await prettier
    .format(source, { ...projectFormattingOptions, ...overrides, filepath: file, plugins, tailwindStylesheet })
    .catch((error: Error) => {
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
