/*
 * Nothing in the repository is in French but what the player reads: the name
 * of no file and no folder under the roots below, and no id of a catalogue,
 * carries a French word. The words are those the deliveries brought, kept here
 * once they are gone from the names. One exception, the owner's: the chapter
 * `royaume`, as `main` has it.
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { COLLECTION_IDS, SKIN_IDS, SLOT_IDS, WEAPON_IDS } from "@/game/data/delivery-ids"

const ROOT = fileURLToPath(new URL("..", import.meta.url))
const ROOTS = ["public", "art", "src", "server", "tools", "scripts"]
const SKIPPED = new Set(["node_modules", "dist", ".git"])
/** The chapter as `main` has it: nothing under its folder is asked. */
const CHAPTER = "src/game/world/royaume"
const CATALOGUES = ["src/game/data/skin-catalogue.json", "src/game/data/wardrobe-catalogue.json", "src/game/data/chest-models.json"]
/** The images of the maps, named by the ids of the game: the id of the kingdom's map carries its name. */
const MAPS = "public/assets/maps/"
const MAP_WORDS: ReadonlySet<string> = new Set(["royaume"])

/** Whether a path may carry `word` by the maps' allowance: the kingdom's name in the images of the maps, nothing else anywhere. */
const mapWord = (path: string, word: string) => path.startsWith(MAPS) && MAP_WORDS.has(word)
/** The keys of a catalogue whose value, or whose keys when it is a look, name an id. */
const ID_KEYS = /^(id|slot|slots|collection|piece|pieces|weapon|model|chapter)$/

/** Words of the deliveries that stay out of the refusal: English as well, a name, or too short to tell. */
const KEPT = new Set([
  "bots",
  "brut",
  "camo",
  "carmine",
  "casino",
  "chat",
  "cyberpunk",
  "de",
  "desert",
  "dragon",
  "drake",
  "du",
  "forge",
  "gendarmerie",
  "lame",
  "lion",
  "massif",
  "neon",
  "or",
  "pixel",
  "pirates",
  "rainette",
  "royal",
  "sakura",
  "spectral",
  "spectre",
  "steampunk",
  "surplus",
  "surcharge",
  "use",
  "violette",
  "void",
])

/** The French words a name must not carry. */
const FRENCH: ReadonlySet<string> = new Set(
  [
    // The skins of the delivery.
    ...Object.keys(SKIN_IDS).flatMap((id) => id.split("-")),
    // The wardrobe: its slots, its collections, the one made under a French name.
    ...Object.keys(SLOT_IDS),
    ...Object.keys(COLLECTION_IDS),
    "gilet",
    "jaune",
    // The weapons the arms delivery names in French, and the weapon id given up.
    "arbalete",
    "impulsion",
    "couteau",
    ...Object.keys(WEAPON_IDS),
    // The rest of what the deliveries brought.
    "royaume",
    "vignette",
    "vignettes",
    "vestiaire",
    "emplacements",
    "tenues",
    "dossier",
    "coffre",
    "coffres",
    "apercu",
    "apercus",
    "categorie",
    "rarete",
  ].filter((word) => !KEPT.has(word)),
)

/** The words of a name: split on its separators, its digits and the case of its letters; a letter outside the printable ASCII is French on its own. */
const french = (name: string): string[] =>
  !/^[ -~]*$/.test(name)
    ? [name]
    : name
        .normalize("NFD")
        .split(/[-_.\d]+|(?<=[a-z])(?=[A-Z])/)
        .map((word) =>
          word
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .toLowerCase(),
        )
        .filter((word) => FRENCH.has(word))

/** Every path under a root, a folder ending with `/`, as `root/…/name`. */
const paths = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    if (SKIPPED.has(name)) return []

    const path = join(dir, name)
    const as = relative(ROOT, path).replaceAll("\\", "/") + (statSync(path).isDirectory() ? "/" : "")

    return as.endsWith("/") ? [as, ...paths(path)] : [as]
  })

/** Every id a catalogue names: the keys of a look, the values under an id's key, and the models a catalogue is keyed by. */
const ids = (file: string): string[] => {
  const walk = (value: unknown): string[] => {
    if (Array.isArray(value)) return value.flatMap(walk)
    if (!value || typeof value !== "object") return []

    return Object.entries(value).flatMap(([key, entry]) => {
      if (typeof entry === "string") return ID_KEYS.test(key) ? [entry] : []
      // A look worn: its slots are its keys, its pieces its values.
      if (key === "pieces" && !Array.isArray(entry)) {
        const look = entry as Record<string, string>

        return [...Object.keys(look), ...Object.values(look)]
      }

      return walk(entry)
    })
  }
  const catalogue: unknown = JSON.parse(readFileSync(join(ROOT, file), "utf8"))
  const structure = new Set(["slots", "collections"])

  return [...walk(catalogue), ...Object.keys(catalogue as object).filter((key) => !structure.has(key))]
}

describe("the names of the repository", () => {
  it("are English in every file and folder, the chapter's folder alone excepted", () => {
    const offending = ROOTS.flatMap((root) => paths(join(ROOT, root)))
      .filter((path) => !path.startsWith(`${CHAPTER}/`))
      .flatMap((path) =>
        french(path.slice(path.lastIndexOf("/") + 1))
          .filter((word) => !mapWord(path, word))
          .map((word) => `${path}: ${word}`),
      )

    expect(offending).toEqual([])
  })

  it("are English in the ids of the catalogues", () => {
    const offending = CATALOGUES.flatMap((file) => ids(file)).flatMap((id) => french(id).map((word) => `${id}: ${word}`))

    expect(offending).toEqual([])
  })

  it("knows the French it refuses, and where the chapter is", () => {
    expect(french("foret-ancienne-icon.png")).toEqual(["foret", "ancienne"])
    expect(french("body-casque.png")).toEqual(["casque"])
    expect(french("piece-knights-ch_casque_01.png")).toEqual(["casque"])
    expect(french("skinsVignettes")).toEqual(["vignettes"])
    expect(french("gilet-jaune")).toEqual(["gilet", "jaune"])
    expect(french("Écusson.png")).toEqual(["Écusson.png"])
    expect(french("casino-royal.png")).toEqual([])
    expect(french("canard-de-bataille.png")).toEqual(["canard", "bataille"])
    expect(`${CHAPTER}/kingdom-map.ts`.startsWith(`${CHAPTER}/`)).toBe(true)
    expect(paths(join(ROOT, "src/game/world")).some((path) => path === `${CHAPTER}/`)).toBe(true)
  })

  it("let the maps carry the kingdom's name alone, and nowhere else", () => {
    expect(french("operation-royaume.webp")).toEqual(["royaume"])
    expect(mapWord("public/assets/maps/previews/operation-royaume.webp", "royaume")).toBe(true)
    expect(mapWord("public/assets/maps/panoramas/operation-royaume/coffres.webp", "coffres")).toBe(false)
    expect(mapWord("public/assets/models/operation-royaume.webp", "royaume")).toBe(false)
  })
})
