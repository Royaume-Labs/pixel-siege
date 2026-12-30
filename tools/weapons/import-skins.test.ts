import { execFileSync } from "node:child_process"
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { crc32, deflateSync } from "node:zlib"
import { afterEach, describe, expect, it } from "vitest"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import { decodePng, encodePng } from "../shared/png.ts"
import { importSkins } from "./import-skins.ts"

const ROOT = fileURLToPath(new URL("../..", import.meta.url))
const TOOL = "tools/weapons/import-skins.ts"
const RENDERS = join(ROOT, "art/skin-thumbnails/renders")
/** Every weapon of the game has a default card: its model names its folder. */
const MODELS = [...new Set(Object.values(KINGDOM_ARMS).map(({ model }) => model))]
const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
/** The colour the glow maps of the pack carry under a null alpha, and glows of the game, dim and bright. */
const BAND = [0x4c, 0x69, 0x71]
const GOLD = [0xf9, 0xeb, 0xc4]
const SILVER = [0xad, 0xac, 0xae]
const BLOOD = [0x8a, 0x14, 0x20]
const NAVY = [0x00, 0x00, 0x8b]
const BLACK = [0, 0, 0]
/** `GOLD` under half its alpha: the light the game shows for it once folded. */
const HALF_GOLD = [0x7d, 0x76, 0x62]

const chunk = (type: string, data: Buffer) => {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, "ascii"), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

/** An 8-bit palette PNG with a tRNS chunk: the way the glow maps of the pack come. */
const palettePng = (width: number, height: number, palette: number[][], alphas: number[], pixels: number[]) => {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 3
  // A filter byte of 0 before each row.
  const raw = Buffer.alloc((width + 1) * height)
  pixels.forEach((index, at) => (raw[Math.floor(at / width) * (width + 1) + 1 + (at % width)] = index))

  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("PLTE", Buffer.from(palette.flat())),
    chunk("tRNS", Buffer.from(alphas)),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ])
}

const rgbaPng = (width: number, height: number, colours: number[][], alphas: number[]) =>
  encodePng(width, height, Uint8Array.from(colours.flatMap((colour, at) => [...colour, alphas[at]!])))

const pixel = (image: ReturnType<typeof decodePng>, x: number, y: number) => [...image.data.slice((y * image.width + x) * 4, (y * image.width + x) * 4 + 4)]

/** Four rows of six: the glows, the band twice, then black with a glow under half its alpha. */
const BANDED = palettePng(
  6,
  4,
  [BLACK, SILVER, GOLD, BLOOD, NAVY, BAND, GOLD],
  [255, 255, 255, 255, 255, 0, 128],
  [
    1,
    2,
    3,
    4,
    0,
    1, //
    5,
    5,
    5,
    5,
    5,
    5, //
    5,
    5,
    5,
    5,
    5,
    5, //
    0,
    0,
    6,
    0,
    0,
    0,
  ],
)
const CLEAN = rgbaPng(4, 2, [BLACK, SILVER, BLOOD, BLACK, NAVY, BLACK, GOLD, BLACK], Array<number>(8).fill(255))
/** The vignette is drawn as an image: its transparent pixels keep their colour, as the shop needs them. */
const ICON = rgbaPng(2, 2, [GOLD, BAND, BAND, BLACK], [255, 0, 0, 255])
const TEXTURE = rgbaPng(2, 1, [SILVER, GOLD], [255, 255])

/** A skin of the pack's list, under the keys the pack writes. */
const skin = (id: string, glow: string | null, extra: object = {}) => ({
  id: `m4a1__${id}`,
  arme: "m4a1",
  nom: "Casino Royal",
  rarete: "epique",
  collection: "speciale",
  texture: `${id}.png`,
  emissive: glow,
  vignette: `${id}-vignette.png`,
  anime: null,
  ...extra,
})

/** A delivery of a banded glow map, a clean one, and one without any; the files they name are beside its list. */
const delivery = (skins: object[], files: Record<string, Buffer> = {}) => {
  const root = mkdtempSync(join(tmpdir(), "skins-"))
  roots.push(root)
  writeFileSync(join(root, "skins.json"), JSON.stringify({ skins }))

  for (const [name, bytes] of Object.entries({
    "banded.png": TEXTURE,
    "banded-glow.png": BANDED,
    "banded-vignette.png": ICON,
    "clean.png": TEXTURE,
    "clean-glow.png": CLEAN,
    "clean-vignette.png": ICON,
    "plain.png": TEXTURE,
    "plain-vignette.png": ICON,
    ...files,
  })) {
    writeFileSync(join(root, name), bytes)
  }

  return root
}

/** An empty folder the tool writes into, with a default vignette per weapon of the game beside: a pixel whose red is the weapon's rank. */
const output = (): {
  textures: string
  catalogue: string
  renders: string
} => {
  const out = mkdtempSync(join(tmpdir(), "skins-out-"))
  roots.push(out)
  const renders = join(out, "renders")
  mkdirSync(renders)
  MODELS.forEach((model, rank) => writeFileSync(join(renders, `${model}-default-icon.png`), rgbaPng(1, 1, [[rank, 0, 0]], [255])))

  return {
    textures: join(out, "textures"),
    catalogue: join(out, "catalogue.json"),
    renders,
  }
}

const roots: string[] = []

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe("importSkins", () => {
  it("blacks out the erased band of a glow map and keeps every glow, the dim ones too", () => {
    // The pack's glow map carries the band under a null alpha: the game reads the colour anyway.
    expect(pixel(decodePng(BANDED), 2, 1)).toEqual([...BAND, 0])
    const paths = output()
    const done = importSkins(
      delivery([
        skin("banded", "banded-glow.png"),
        skin("clean", "clean-glow.png"),
        skin("plain", null),
      ]),
      paths,
    )

    expect(done).toEqual({ skins: 3, cleaned: 1 })
    expect(readdirSync(join(paths.textures, "m4a1")).sort()).toEqual([
      "banded-glow.png",
      "banded-icon.png",
      "banded.png",
      "clean-glow.png",
      "clean-icon.png",
      "clean.png",
      "default-icon.png",
      "plain-icon.png",
      "plain.png",
    ])

    const glow = decodePng(readFileSync(join(paths.textures, "m4a1", "banded-glow.png")))
    expect([glow.width, glow.height]).toEqual([6, 4])
    expect(pixel(glow, 0, 0)).toEqual([...SILVER, 255])
    expect(pixel(glow, 1, 0)).toEqual([...GOLD, 255])
    // A glow dimmer than the band stays: nothing is cut by luminance.
    expect(pixel(glow, 2, 0)).toEqual([...BLOOD, 255])
    expect(pixel(glow, 3, 0)).toEqual([...NAVY, 255])
    expect(pixel(glow, 2, 1)).toEqual([...BLACK, 255])
    expect(pixel(glow, 5, 2)).toEqual([...BLACK, 255])
    expect(pixel(glow, 0, 3)).toEqual([...BLACK, 255])
    // A glow under half its alpha shows half its light, opaque.
    expect(pixel(glow, 2, 3)).toEqual([...HALF_GOLD, 255])

    // A clean glow map, the textures and the vignettes are the bytes of the pack.
    for (const [file, bytes] of [
      ["clean-glow.png", CLEAN],
      ["banded.png", TEXTURE],
      ["banded-icon.png", ICON],
      ["clean.png", TEXTURE],
      ["clean-icon.png", ICON],
      ["plain.png", TEXTURE],
      ["plain-icon.png", ICON],
    ] as const) {
      expect(readFileSync(join(paths.textures, "m4a1", file)).equals(bytes)).toBe(true)
    }
  })

  it("gives the ids of the pack the names of the game, its weapons too, and keeps the display names", () => {
    const paths = output()
    const pack = {
      "foret_ancienne.png": TEXTURE,
      "foret_ancienne-vignette.png": ICON,
      "foret_ancienne-glow.png": CLEAN,
      "couteau.png": TEXTURE,
      "couteau-vignette.png": ICON,
      "roi_de_coeur.png": TEXTURE,
      "roi_de_coeur-vignette.png": ICON,
      "pixel_arcade.png": TEXTURE,
      "pixel_arcade-vignette.png": ICON,
    }
    importSkins(
      delivery(
        [
          skin("foret_ancienne", "foret_ancienne-glow.png", { collection: "saison_1" }),
          skin("couteau", null, { id: "couteau__lame_du_roi", arme: "couteau", collection: "saison_1", rarete: "commune" }),
          skin("roi_de_coeur", null, { nom: "Roi de Cœur" }),
          // Already English: the underscores of the pack become dashes, nothing else moves.
          skin("pixel_arcade", null, { collection: "saison_1" }),
        ],
        pack,
      ),
      paths,
    )

    expect(readdirSync(join(paths.textures, "m4a1")).sort()).toEqual([
      "ancient-forest-glow.png",
      "ancient-forest-icon.png",
      "ancient-forest.png",
      "default-icon.png",
      "king-of-hearts-icon.png",
      "king-of-hearts.png",
      "pixel-arcade-icon.png",
      "pixel-arcade.png",
    ])
    expect(readdirSync(join(paths.textures, "knife")).sort()).toEqual(["default-icon.png", "kings-blade-icon.png", "kings-blade.png"])
    expect(readFileSync(join(paths.textures, "m4a1", "ancient-forest-glow.png")).equals(CLEAN)).toBe(true)
    const catalogue = JSON.parse(readFileSync(paths.catalogue, "utf8")) as Record<
      string,
      {
        id: string
        name: string
        glow?: boolean
      }[]
    >

    expect(catalogue.m4a1).toEqual([
      { id: "ancient-forest", name: "Casino Royal", rarity: "epic", glow: true },
      { id: "king-of-hearts", name: "Roi de cœur", rarity: "epic", universal: true },
      { id: "pixel-arcade", name: "Casino Royal", rarity: "epic" },
    ])
    expect(catalogue.knife).toEqual([{ id: "kings-blade", name: "Casino Royal", rarity: "common" }])
  })

  it("writes the catalogue: the rarity in English, the universal skins, the glow and the frames", () => {
    const paths = output()
    const animated = { texture: "clean.png", emissive: "clean-glow.png", images: 8, ips: 10, repeatY: 4 / 3 }
    importSkins(
      delivery([
        skin("banded", "banded-glow.png"),
        skin("plain", null, { collection: "saison_1", rarete: "legendaire", nom: "Or Massif" }),
        skin("moving", null, { anime: animated, vignette: "clean-vignette.png", collection: "saison_1", rarete: "rare" }),
      ]),
      paths,
    )

    expect(JSON.parse(readFileSync(paths.catalogue, "utf8"))).toEqual({
      m4a1: [
        { id: "banded", name: "Casino Royal", rarity: "epic", universal: true, glow: true },
        { id: "plain", name: "Or Massif", rarity: "legendary" },
        {
          id: "moving",
          name: "Casino Royal",
          rarity: "rare",
          glow: true,
          anim: [8, 10, 4 / 3],
        },
      ],
    })
  })

  it("lays the default vignette of every weapon after the skins, and leaves a « Standard » skin of the pack its own vignette", () => {
    const paths = output()
    // The pack has a « Standard » skin too: its vignette is a skin's, written in the loop.
    importSkins(
      delivery([
        skin("plain", null),
        skin("standard", null, { texture: "plain.png", vignette: "plain-vignette.png", rarete: "commune", collection: "saison_1" }),
      ]),
      paths,
    )

    for (const [rank, model] of MODELS.entries()) {
      expect(pixel(decodePng(readFileSync(join(paths.textures, model, "default-icon.png"))), 0, 0)).toEqual([rank, 0, 0, 255])
    }
    // A weapon the pack gives no skin keeps a folder for its default card.
    expect(readdirSync(join(paths.textures, "awp"))).toEqual(["default-icon.png"])
    expect(readdirSync(join(paths.textures, "m4a1")).sort()).toEqual(["default-icon.png", "plain-icon.png", "plain.png", "standard-icon.png", "standard.png"])
    expect(readFileSync(join(paths.textures, "m4a1", "standard-icon.png")).equals(ICON)).toBe(true)
    expect(readFileSync(join(paths.textures, "m4a1", "standard.png")).equals(TEXTURE)).toBe(true)
    expect(JSON.parse(readFileSync(paths.catalogue, "utf8")).m4a1.map(({ id }: { id: string }) => id)).toEqual(["plain", "standard"])
  })

  it("holds, under art/, the default vignette of every weapon of the game, one each, and copies them as they are", () => {
    const paths = output()
    expect(readdirSync(RENDERS).sort()).toEqual(MODELS.map((model) => `${model}-default-icon.png`).sort())

    importSkins(delivery([skin("plain", null)]), { ...paths, renders: RENDERS })

    for (const model of MODELS) {
      expect(readFileSync(join(paths.textures, model, "default-icon.png")).equals(readFileSync(join(RENDERS, `${model}-default-icon.png`)))).toBe(true)
    }
  })

  it("refuses the whole import, before anything is emptied, when a weapon has no default vignette", () => {
    const paths = output()
    const last = MODELS.at(-1)!
    rmSync(join(paths.renders, `${last}-default-icon.png`))
    mkdirSync(paths.textures)
    writeFileSync(join(paths.textures, "kept.txt"), "the skins of the last import")

    expect(() => importSkins(delivery([skin("plain", null)]), paths)).toThrow(`No default vignette for ${last}`)
    expect(readdirSync(paths.textures)).toEqual(["kept.txt"])
    expect(existsSync(paths.catalogue)).toBe(false)
  })

  it("refuses what is not a PNG of the pack, a weapon or a rarity the game knows, and a bad id", () => {
    const spoiled = delivery([skin("banded", "banded-glow.png")])
    writeFileSync(join(spoiled, "banded.png"), Buffer.from("not a png"))
    const empty = mkdtempSync(join(tmpdir(), "skins-"))
    roots.push(empty)

    expect(() => importSkins(delivery([skin("banded", "../elsewhere.png")]), output())).toThrow(/Outside the pack/)
    expect(() => importSkins(spoiled, output())).toThrow(/Not a PNG: banded.png/)
    expect(() => importSkins(delivery([skin("banded", null, { arme: "laser" })]), output())).toThrow(/Unknown: banded/)
    expect(() => importSkins(delivery([skin("banded", null, { rarete: "mythique" })]), output())).toThrow(/Unknown: banded/)
    expect(() => importSkins(delivery([skin("Royal", null)]), output())).toThrow(/Bad id: m4a1__Royal/)
    expect(() => importSkins(empty, output())).toThrow(/ENOENT/)
  })

  it("wants the folder of the delivery on the command line", () => {
    expect(() => execFileSync(process.execPath, ["--import", "./server/alias.mjs", TOOL], { cwd: ROOT })).toThrow(/Missing the skins folder/)
  })
})
