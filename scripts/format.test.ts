import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import * as prettier from "prettier"
import { afterAll, describe, expect, it } from "vitest"
import { createProjectStylePlugin, projectFormattingOptions } from "./format-style.ts"

const plugins = [createProjectStylePlugin()]

/** Formats, and checks that a second pass changes nothing. */
const format = async (source: string, filepath = "example.ts") => {
  const options = { ...projectFormattingOptions, filepath, plugins }
  const formatted = await prettier.format(source, options)
  expect(await prettier.format(formatted, options)).toBe(formatted)
  return formatted
}

describe("formatting style", () => {
  it("keeps imports and hook dependencies on one line", async () => {
    const names = Array.from({ length: 20 }, (_, index) => `someLongName${index}`).join(", ")
    expect(await format(`import {\n${names}\n} from "./names.ts"`)).toBe(`import { ${names} } from "./names.ts"\n`)
    expect(await format("useEffect(() => { send() }, [first, second])")).toBe("useEffect(() => {\n  send()\n}, [first, second])\n")
  })

  it("opens nested objects and keeps flat ones on a line", async () => {
    expect(await format("const a = { point: { x: 1, y: -2 }, size: 3 }")).toBe("const a = {\n  point: { x: 1, y: -2 },\n  size: 3,\n}\n")
    expect(await format("const a = { id: first, x: 1, y: view.y }")).toBe("const a = { id: first, x: 1, y: view.y }\n")
  })

  it("separates the stages of a function, not each instruction", async () => {
    const source = "function run() { if (busy) return; const a = 1; const b = 2; for (const x of all) { add(x) } done() }"
    expect(await format(source)).toBe(
      "function run() {\n  if (busy) return\n\n  const a = 1\n  const b = 2\n\n  for (const x of all) {\n    add(x)\n  }\n\n  done()\n}\n",
    )
  })

  it("opens returned JSX that has children", async () => {
    expect(await format("const A = () => { return <p>{name}</p> }", "a.tsx")).toBe("const A = () => {\n  return (\n    <p>\n      {name}\n    </p>\n  )\n}\n")
  })

  it("keeps comments and ignored code", async () => {
    const source = "// header\nimport { a, /* why */ b } from 'lib'\n// prettier-ignore\nconst grid=[1,2,\n  3,4]\n"
    const formatted = await format(source)

    for (const part of ["// header", "/* why */", "const grid=[1,2,\n  3,4]"]) {
      expect(formatted).toContain(part)
    }
  })

  it("lays an arrow of many parameters out as a declaration was, a short one on a line, a method as ever", async () => {
    const five = `export const createAttachmentsApi = (store: GameStore, userOf: UserOf, signInConfigured: boolean, roy: RoyConfig | null, { now = Date.now, till }: {
  now?: () => number
  till: ShopTill
}) => {
  const alone = createQueue()
  return alone
}
`
    expect(await format(five)).toBe(`export const createAttachmentsApi = (
  store: GameStore,
  userOf: UserOf,
  signInConfigured: boolean,
  roy: RoyConfig | null,
  {
    now = Date.now,
    till,
  }: {
    now?: () => number
    till: ShopTill
  },
) => {
  const alone = createQueue()
  return alone
}
`)
    expect(await format("const alone = (store: GameStore) => {\n  return store\n}\n")).toBe("const alone = (store: GameStore) => {\n  return store\n}\n")
    expect(
      await format(
        "class Api {\n  create(store: string, userOf: string, signInConfigured: boolean, roy: string | null, options: { now?: () => number; till: string }) {\n    return options.till\n  }\n}\n",
      ),
    ).toBe(
      "class Api {\n  create(\n    store: string,\n    userOf: string,\n    signInConfigured: boolean,\n    roy: string | null,\n    options: {\n      now?: () => number\n      till: string\n    },\n  ) {\n    return options.till\n  }\n}\n",
    )
  })
})

describe("scripts", () => {
  const folder = mkdtempSync(join(tmpdir(), "format-"))
  afterAll(() => rmSync(folder, { recursive: true }))

  const script = (name: string, ...args: string[]) => spawnSync(process.execPath, [join(import.meta.dirname, name), ...args], { cwd: folder, encoding: "utf8" })

  // Spawns the formatter as a process of its own, thrice: under a whole suite running at once, that outlasts the default.
  it("checks without writing, then writes", { timeout: 60_000 }, () => {
    const file = join(folder, "source.ts")
    writeFileSync(file, "const a={b:1};")
    expect(script("format.ts", "source.ts").status).toBe(1)
    expect(script("format.ts", "--check", "source.ts").stderr).toContain("source.ts")
    expect(readFileSync(file, "utf8")).toBe("const a={b:1};")
    expect(script("format.ts", "--write", "source.ts").status).toBe(0)
    expect(readFileSync(file, "utf8")).toBe("const a = { b: 1 }\n")
    expect(script("format.ts", "--check", "source.ts").status).toBe(0)
  })

  it("accepts only conventional commit messages", () => {
    const status = (message: string) => {
      writeFileSync(join(folder, "message"), message)
      return script("validate-commit-message.ts", "message").status
    }
    expect(status("fix(combat): keep the ammo\n\nWhy.")).toBe(0)
    expect(status("Merge branch 'main'")).toBe(0)
    expect(status("fixed stuff")).toBe(1)
  })
})
