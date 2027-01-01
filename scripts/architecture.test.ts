/*
 * The rules an import breaks first, read from the files themselves: no
 * program is built, so this runs as fast as the tree is read. Each test pins
 * one rule of the root `AGENTS.md`, and says the file and the import that
 * broke it.
 */
import { readdirSync, readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const ALIAS = "@/"
const GAME = ["src/game", "src/shared"]
const INTERFACE = ["src/app", "src/components", "src/data", "src/engine", "src/features", "src/hooks", "src/lib", "src/types"]
/** Where the game plugs itself in: its own side reaches neither the shell nor the screens. */
const ENGINE = "src/engine"
/** The roots where a feature is a folder: the cards of the game, and every screen. */
const FEATURE_ROOTS = ["src/components/game", "src/features"]

/** Where `@/…` lands, `null` for a package, a builtin or a relative path. */
const at = (specifier: string) => (specifier.startsWith(ALIAS) ? `src/${specifier.slice(ALIAS.length)}` : null)

const within = (path: string | null, folder: string) => path !== null && (path === folder || path.startsWith(`${folder}/`))

const name = (file: string) => file.slice(file.lastIndexOf("/") + 1)

/** Every TypeScript file under `folder`, as `src/…/name.ts`, `/`-separated even on Windows. */
const files = (folder: string): string[] =>
  readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = `${folder}/${entry.name}`

    if (entry.isDirectory()) return files(path)

    return /\.tsx?$/.test(entry.name) ? [path] : []
  })

/** Every folder at and under `folder`, itself first. */
const folders = (folder: string): string[] => [
  folder,
  ...readdirSync(join(ROOT, folder), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => folders(`${folder}/${entry.name}`)),
]

/** Every module a file reaches: what it imports or re-exports, what it imports for its side effects, and what it loads lazily. */
const reached = (source: string): string[] =>
  [
    ...source.matchAll(/\bfrom\s*["']([^"']+)["']/g),
    ...source.matchAll(/^\s*import\s*["']([^"']+)["']/gm),
    ...source.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/g),
  ].flatMap((found) => found.slice(1, 2))

/** Every file under the sources with the modules it reaches. */
const sources = files("src").map((file) => [file, reached(readFileSync(join(ROOT, file), "utf8"))] as const)

/** The files of `folders` reaching a module `does` accept, as `file → module`: `does` is asked of the module and of the file that reaches it. */
const offenders = (folders: readonly string[], does: (specifier: string, file: string) => boolean) =>
  sources
    .filter(([file]) => folders.some((folder) => within(file, folder)))
    .flatMap(([file, specifiers]) => specifiers.filter((specifier) => does(specifier, file)).map((specifier) => `${file} → ${specifier}`))

/** The files that wear the name of a feature before a dash: they belong in the folder of that feature, without it. */
const wearing = (feature: string, names: readonly string[]) => names.filter((name) => name.startsWith(`${feature}-`))

const isAFile = (path: string) => {
  try {
    return readFileSync(join(ROOT, path), "utf8").length > 0
  } catch {
    return false
  }
}

describe("the imports of the sources", () => {
  it("are read: the tree is walked, not skipped", () => {
    expect(sources.length).toBeGreaterThan(500)
  })

  it("go through @/ to reach src/: never a relative path under src/, never `../` out of a folder", () => {
    expect(offenders(["src"], (specifier) => specifier.startsWith("./") || specifier.startsWith("../"))).toEqual([])
  })

  it("keep @/ pointing at src/", () => {
    const { compilerOptions } = JSON.parse(readFileSync(join(ROOT, "tsconfig.json"), "utf8")) as { compilerOptions: { paths: Record<string, string[]> } }

    expect(compilerOptions.paths[`${ALIAS}*`]).toEqual(["./src/*"])
  })

  it("never let the game import React nor the interface", () => {
    const isInterface = (specifier: string) => /^react(-dom)?(\/|$)/.test(specifier) || INTERFACE.some((folder) => within(at(specifier), folder))

    expect(offenders(GAME, isInterface)).toEqual([])
  })

  it("let the router alone load the screens: nothing else of the shell reaches one", () => {
    /** Whether a module is the screen of a feature: the death screen alone is an overlay the stage of the run mounts, as the pause is. */
    const isAScreen = (specifier: string) => /^src\/features\/[^/]+\/screen$/.test(at(specifier) ?? "") && !at(specifier)?.startsWith("src/features/death/")

    const shell = sources.filter(([file]) => within(file, "src/app") && !within(file, "src/app/router")).map(([file]) => file)

    expect(isAScreen("@/features/shop/screen")).toBe(true)
    // The pause and the death screen are overlays the stage of the run mounts, not screens the router loads.
    expect(isAScreen("@/features/pause/menu")).toBe(false)
    expect(isAScreen("@/features/death/screen")).toBe(false)
    expect(offenders(shell, isAScreen)).toEqual([])
  })

  it("never let a feature import another feature", () => {
    /** Whether a module is another feature than `file`'s: the mock of the HUD alone shows the death screen over it, as the game does. */
    const crosses = (specifier: string, file: string) => {
      const target = at(specifier)
      if (target === null || !within(target, "src/features")) return false

      const theirs = target.split("/").slice(0, 3).join("/")
      const mine = file.split("/").slice(0, 3).join("/")

      return theirs !== mine && !(mine === "src/features/hud" && theirs === "src/features/death")
    }

    expect(crosses("@/features/home/panel", "src/features/home/screen.tsx")).toBe(false)
    expect(crosses("@/features/shop/screen", "src/features/home/screen.tsx")).toBe(true)
    expect(crosses("@/features/death/screen", "src/features/hud/screen.tsx")).toBe(false)
    expect(crosses("@/features/pause/menu", "src/features/hud/screen.tsx")).toBe(true)
    expect(crosses("@/features/shop/screen", "src/features/hud/screen.tsx")).toBe(true)
    expect(crosses("@/components/game/hud/hud", "src/features/hud/screen.tsx")).toBe(false)
    expect(offenders(["src/features"], crosses)).toEqual([])
  })

  it("never let what stands under the screens read a provider, a screen, or the engine", () => {
    const above = (specifier: string) => ["src/app", "src/features", ENGINE].some((folder) => within(at(specifier), folder))
    const lowest = (specifier: string) => above(specifier) || within(at(specifier), "src/components") || within(at(specifier), "src/data")

    expect(offenders(["src/components", "src/data", "src/types"], above)).toEqual([])
    expect(offenders(["src/hooks", "src/lib"], lowest)).toEqual([])
  })

  it("never let the port reach the shell nor the screens, nor its own side the adapters of the game", () => {
    const engine = sources.filter(([file]) => within(file, ENGINE))
    const shell = (specifier: string) => ["src/app", "src/features", "src/components"].some((folder) => within(at(specifier), folder))
    const adapters = (specifier: string) => within(at(specifier), "src/engine/game") || within(at(specifier), "src/engine/server")
    // The port itself and its Three.js side: neither is an adapter of the game.
    const own = ([file]: (typeof sources)[number]) => file.split("/").length === 3 || within(file, "src/engine/three") || within(file, "src/engine/fallbacks")

    expect(engine.flatMap(([file, specifiers]) => specifiers.filter(shell).map((specifier) => `${file} → ${specifier}`))).toEqual([])
    expect(engine.filter(own).flatMap(([file, specifiers]) => specifiers.filter(adapters).map((specifier) => `${file} → ${specifier}`))).toEqual([])
    // The server's side stands under the game's.
    expect(offenders(["src/engine/server"], (specifier) => within(at(specifier), "src/engine/game"))).toEqual([])
  })

  it("keep a feature in a folder, never in the prefix of its files", () => {
    const offenders = FEATURE_ROOTS.flatMap((root) =>
      folders(root).flatMap((folder) => {
        const feature = name(folder)
        // A file beside the folder that wears its name belongs inside, without the name.
        const beside =
          folder === root
            ? []
            : readdirSync(join(ROOT, dirname(folder)), { withFileTypes: true })
                .filter((entry) => entry.isFile())
                .map((entry) => `${dirname(folder)}/${entry.name}`)

        return [...files(folder), ...beside].filter((file) => wearing(feature, [name(file)]).length > 0)
      }),
    )

    expect(offenders).toEqual([])
  })

  it("names a file that wears its feature's name before a dash, and only that", () => {
    expect(wearing("hud", ["hud-crosshair.tsx", "hud.tsx", "crosshair.tsx", "hud/announcement.tsx"])).toEqual(["hud-crosshair.tsx"])
    expect(wearing("locker-room", ["locker-room-screen.tsx", "screen.tsx"])).toEqual(["locker-room-screen.tsx"])
    expect(wearing("crate", ["crate-room.ts", "crates.ts"])).toEqual(["crate-room.ts"])
  })
})

describe("the screens of development", () => {
  it("are listed as such, with the test standing in for them where the server of development does not run", () => {
    const screens = readFileSync(join(ROOT, "src/app/router/screens.ts"), "utf8")
    const registry = readFileSync(join(ROOT, "src/app/router/screen-registry.ts"), "utf8")

    expect(screens).toMatch(/DEVELOPMENT: readonly string\[\] = \["kit", "hud"\]/)
    expect(registry).toMatch(/import\.meta\.env\.DEV\s*\? lazyScreen/)
    // Each is reached by one lazy load alone, behind the test of the development build.
    expect(registry.match(/import\("@\/features\/(kit|hud)\//g)).toEqual(['import("@/features/kit/', 'import("@/features/hud/'])
    expect(isAFile("src/features/pending/screen.tsx")).toBe(true)
  })
})
