import { execFileSync } from "node:child_process"
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"
import { BOOSTS, type BoostId } from "@/game/data/boosts"
import { finishOf, SHOT_FINISHES, type ShotFinish } from "@/game/data/shot-finishes"
import { decodePng, encodePng } from "../shared/png.ts"
import { importCosmetics, type ImportPaths } from "./import-cosmetics.ts"

const ROOT = fileURLToPath(new URL("../..", import.meta.url))
const TOOL = "tools/cosmetics/import-cosmetics.ts"
const FINISHES = SHOT_FINISHES.map(({ id }) => id)
const BOOSTS_IDS = Object.keys(BOOSTS)

/** A finish of the delivery as the tests draw it: the scene in little, 13 × 11. */
const WIDTH = 13
const HEIGHT = 11
/** A shade of the steel of the barrel: no colour of its own. */
const STEEL = [0x6b, 0x70, 0x76]
/** Where the scene stands in its picture, and its size. */
const SUBJECT = { x: 3, y: 4, width: 7, height: 3 }

/** A boost of the delivery as the tests draw it: a sheet of paper under a seal, 9 × 12. */
const EMBLEM = { width: 9, height: 12 }
/** Where the emblem stands in its picture, and its size. */
const SEAL = { x: 2, y: 2, width: 5, height: 8 }
const PAPER = [0xec, 0xee, 0xf0]
/** The colour of the seal by boost: green, blue, amber. */
const SEALS = [
  [0x6f, 0xcf, 0x7c],
  [0x2d, 0x7f, 0xe0],
  [0xf0, 0xb4, 0x3c],
]
/** The Blockbench scene beside a picture, as the tests write it. */
const SCENE = JSON.stringify({
  name: "emblem",
  elements: [{ name: "sheet" }],
  groups: [{ name: "emblem" }],
  textures: [{ name: "paper" }],
})

type Made = (id: string) => Buffer
type Pictures = Partial<Record<string, Made>>

const roots: string[] = []

/** A folder the tool writes into, empty until then. */
const folder = (prefix: string) => {
  const out = mkdtempSync(join(tmpdir(), prefix))
  roots.push(out)
  return out
}

const rgb = (colour: number) => [(colour >> 16) & 255, (colour >> 8) & 255, colour & 255]

const put = (data: Uint8Array, width: number, x: number, y: number, [red, green, blue]: number[], alpha = 255) => {
  if (x < 0 || x >= width || y < 0 || y >= data.length / width / 4) return

  data.set([red!, green!, blue!, alpha], (y * width + x) * 4)
}

/** A barrel of steel, a flash of a core over petals, a tracer of three pixels: the scene of the delivery. */
const draw = (data: Uint8Array, finish: ShotFinish) => {
  const [core, outer, tracer] = [finish.flashCore, finish.flashOuter, finish.tracer].map(rgb)

  for (const [x, y] of [
    [3, 4],
    [3, 5],
    [3, 6],
    [4, 5],
  ])
    put(data, WIDTH, x, y, STEEL)

  put(data, WIDTH, 5, 5, outer)
  put(data, WIDTH, 6, 4, outer)
  put(data, WIDTH, 6, 5, core)
  put(data, WIDTH, 6, 6, outer)
  put(data, WIDTH, 7, 5, tracer)
  put(data, WIDTH, 8, 5, tracer)
  put(data, WIDTH, 9, 5, tracer)
}

/** The picture of a finish, `moved` from its place; `extra` draws over it. What leaves the picture is not drawn. */
const picture = (finish: ShotFinish, moved: [number, number] = [0, 0], extra: ((data: Uint8Array, finish: ShotFinish) => void) | null = null) => {
  const scene = new Uint8Array(WIDTH * HEIGHT * 4)
  const data = new Uint8Array(WIDTH * HEIGHT * 4)

  draw(scene, finish)

  for (let y = 0; y < HEIGHT; y++) {
    for (let x = 0; x < WIDTH; x++) {
      const at = (y * WIDTH + x) * 4
      if (scene[at + 3]) put(data, WIDTH, x + moved[0], y + moved[1], [scene[at]!, scene[at + 1]!, scene[at + 2]!])
    }
  }

  extra?.(data, finish)

  return encodePng(WIDTH, HEIGHT, data)
}

/** What a finish could come wrong with, a fault each. */
const SPOILED = {
  cut: (id: string) => picture(finishOf(id)!, [4, 0]),
  offCentre: (id: string) => picture(finishOf(id)!, [2, 0]),
  blended: (id: string) => picture(finishOf(id)!, [0, 0], (data) => put(data, WIDTH, 2, 5, STEEL, 128)),
  foreign: (id: string) => picture(finishOf(id)!, [0, 0], (data) => put(data, WIDTH, 10, 5, [0xff, 0, 0xff])),
  missing: (id: string) =>
    picture(finishOf(id)!, [0, 0], (data, { flashCore }) => {
      for (const x of [7, 8, 9]) put(data, WIDTH, x, 5, rgb(flashCore))
    }),
  elsewhere: (id: string) => picture(finishOf(id)!, [0, 0], (data, { tracer }) => put(data, WIDTH, 10, 5, rgb(tracer))),
  empty: () => encodePng(WIDTH, HEIGHT, new Uint8Array(WIDTH * HEIGHT * 4)),
}

/** The picture of a boost, `seal` under the paper; `taller` makes its subject one pixel higher. */
const emblem = (id: string, seal = SEALS[BOOSTS_IDS.indexOf(id)]!, taller = false) => {
  const data = new Uint8Array(EMBLEM.width * EMBLEM.height * 4)

  for (let y = 2; y < 10; y++) {
    for (let x = 2; x < 7; x++) put(data, EMBLEM.width, x, y, y < 8 ? PAPER : seal)
  }

  if (taller) put(data, EMBLEM.width, 2, 1, seal)

  return encodePng(EMBLEM.width, EMBLEM.height, data)
}

/** The folders of the delivery, by the kind of its list, and the prefix of its files. */
const FOLDERS: Readonly<Record<string, string>> = { finish: "finishes", boost: "boosts" }

/** A delivery: the pictures given, each beside its scene, and the other entries of its list. A scene `null` is not written. */
const delivery = (
  finishes: Pictures,
  boosts: Pictures,
  {
    scene,
    listed = [],
  }: {
    scene?: (kind: string, id: string) => string | null
    listed?: object[]
  } = {},
) => {
  const root = folder("cosmetics-")
  const entries = [
    ...Object.entries(finishes).map(([id, made]) => ({ kind: "finish", id, name: finishOf(id)!.name, made: made! })),
    ...Object.entries(boosts).map(([id, made]) => ({ kind: "boost", id, name: BOOSTS[id as BoostId].name, made: made! })),
  ]

  for (const { kind, id, made } of entries) {
    mkdirSync(join(root, FOLDERS[kind]!), { recursive: true })
    const file = `${FOLDERS[kind]}/${kind}-${id}`

    writeFileSync(join(root, `${file}.png`), made(id))
    const text = scene ? scene(kind, id) : SCENE
    if (text !== null) writeFileSync(join(root, `${file}.bbmodel`), text)
  }

  writeFileSync(
    join(root, "cosmetics.json"),
    JSON.stringify([...entries.map(({ kind, id, name }) => ({ id, name, kind, file: `${FOLDERS[kind]}/${kind}-${id}.png` })), ...listed]),
  )
  return root
}

/** Empty folders the tool writes into. */
const output = (): ImportPaths => {
  const out = folder("cosmetics-out-")
  return {
    pictures: join(out, "pictures"),
    sources: join(out, "sources"),
    catalogues: join(out, "catalogues"),
  }
}

const json = (file: string) => JSON.parse(readFileSync(file, "utf8")) as string[]

const every = Object.fromEntries(FINISHES.map((id) => [id, (id: string) => picture(finishOf(id)!)]))
const everyBoost = Object.fromEntries(BOOSTS_IDS.map((id) => [id, emblem]))

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true })
})

describe("importCosmetics", () => {
  it("takes every picture of both kinds, whole, centred, at one place and its own: cut to the subject, listed in the order of the game, its scene kept", () => {
    const paths = output()
    const done = importCosmetics(
      delivery(every, everyBoost, {
        listed: [{ id: "royaume", name: "COFFRE ROYAUME", kind: "crate", file: "crates/crate-royaume.png" }],
      }),
      paths,
    )

    expect(done.finish.taken).toEqual(
      FINISHES.map((id) => ({
        id,
        width: WIDTH,
        height: HEIGHT,
        subject: SUBJECT,
        offCentre: [0, 0],
      })),
    )
    expect(done.boost.taken).toEqual(
      BOOSTS_IDS.map((id) => ({
        id,
        width: EMBLEM.width,
        height: EMBLEM.height,
        subject: SEAL,
        offCentre: [0, 0],
      })),
    )
    expect(done.finish.refused).toEqual([])
    expect(done.finish.missing).toEqual([])
    expect(done.boost.refused).toEqual([])
    expect(done.boost.missing).toEqual([])

    expect(readdirSync(join(paths.pictures!, "finishes")).sort()).toEqual(FINISHES.map((id) => `${id}.png`).sort())
    expect(readdirSync(join(paths.pictures!, "boosts")).sort()).toEqual(BOOSTS_IDS.map((id) => `${id}.png`).sort())
    expect(readdirSync(paths.pictures!).sort()).toEqual(["boosts", "finishes"])
    expect(json(join(paths.catalogues!, "finish-pictures.json"))).toEqual(FINISHES)
    expect(json(join(paths.catalogues!, "boost-pictures.json"))).toEqual(BOOSTS_IDS)

    for (const id of FINISHES) expect(readFileSync(join(paths.sources!, "finishes", `${id}.bbmodel`), "utf8")).toBe(SCENE)

    for (const id of BOOSTS_IDS) expect(readFileSync(join(paths.sources!, "boosts", `${id}.bbmodel`), "utf8")).toBe(SCENE)

    // The picture served is the subject alone: the pixels of the delivery, row for row, nothing scaled nor moved.
    const blood = decodePng(readFileSync(join(paths.pictures!, "finishes", "blood.png")))
    const scene = decodePng(picture(finishOf("blood")!))

    expect([blood.width, blood.height]).toEqual([SUBJECT.width, SUBJECT.height])

    for (let row = 0; row < SUBJECT.height; row++) {
      const ofScene = ((SUBJECT.y + row) * WIDTH + SUBJECT.x) * 4
      expect(blood.data.subarray(row * SUBJECT.width * 4, (row + 1) * SUBJECT.width * 4)).toEqual(scene.data.subarray(ofScene, ofScene + SUBJECT.width * 4))
    }
  })

  it("leaves a finish out that is cut, off the middle, antialiased, in a colour of its own, short of a colour, at another place, or empty, and takes the rest", () => {
    const paths = output()
    const done = importCosmetics(
      delivery(
        {
          ember: SPOILED.cut,
          bone: SPOILED.offCentre,
          ink: SPOILED.blended,
          frost: SPOILED.foreign,
          blood: SPOILED.missing,
          jade: SPOILED.elsewhere,
          gold: SPOILED.empty,
          "water-lily": every["water-lily"]!,
          brimstone: every.brimstone!,
          aurora: every.aurora!,
          storm: every.storm!,
        },
        {},
      ),
      paths,
    )

    expect(done.finish.taken.map(({ id }) => id)).toEqual(["water-lily", "brimstone", "aurora", "storm"])
    expect(done.finish.refused).toEqual([
      // Cut, and off the middle with it: every fault is said at once.
      {
        id: "ember",
        why: "its subject reaches the border of the picture: right; its subject stands off the middle of the picture, 3.5 px right and 0 px down",
      },
      { id: "bone", why: "its subject stands off the middle of the picture, 2 px right and 0 px down" },
      { id: "ink", why: "1 pixels neither shown nor hidden" },
      { id: "frost", why: "1 pixels in a colour of their own" },
      { id: "blood", why: `none of its colour #${finishOf("blood")!.tracer.toString(16)}` },
      {
        id: "jade",
        why: `its subject stands at ${SUBJECT.x},${SUBJECT.y} ${SUBJECT.width + 1}x${SUBJECT.height}, the others at ${SUBJECT.x},${SUBJECT.y} ${SUBJECT.width}x${SUBJECT.height}`,
      },
      { id: "gold", why: "nothing shows in it" },
    ])
    expect(done.finish.missing).toEqual(["abyss"])
    expect(readdirSync(join(paths.pictures!, "finishes")).sort()).toEqual(["aurora.png", "brimstone.png", "storm.png", "water-lily.png"])
    expect(json(join(paths.catalogues!, "finish-pictures.json"))).toEqual(["water-lily", "brimstone", "aurora", "storm"])
  })

  it("leaves a boost out that stands at another place, or shows the same as another, and names the ones the delivery lacks", () => {
    const paths = output()
    const done = importCosmetics(
      delivery(
        {},
        {
          "xp-30": emblem,
          "xp-60": (id) => emblem(id, SEALS[1], true),
          "xp-180": (id) => emblem(id, SEALS[0]),
        },
      ),
      paths,
    )

    expect(done.boost.taken.map(({ id }) => id)).toEqual(["xp-30"])
    expect(done.boost.refused).toEqual([
      {
        id: "xp-60",
        why: `its subject stands at ${SEAL.x},${SEAL.y - 1} ${SEAL.width}x${SEAL.height + 1}, the others at ${SEAL.x},${SEAL.y} ${SEAL.width}x${SEAL.height}`,
      },
      { id: "xp-180", why: "the same picture as xp-30" },
    ])
    expect(done.boost.missing).toEqual([])
    expect(readdirSync(join(paths.pictures!, "boosts"))).toEqual(["xp-30.png"])
    expect(json(join(paths.catalogues!, "boost-pictures.json"))).toEqual(["xp-30"])

    // No finish at all in the delivery: none taken, none refused, every one missing.
    expect(done.finish.taken).toEqual([])
    expect(done.finish.refused).toEqual([])
    expect(done.finish.missing).toEqual(FINISHES)
    expect(readdirSync(join(paths.pictures!, "finishes"))).toEqual([])
  })

  it("writes an empty catalogue, and no picture, when nothing is sound", () => {
    const paths = output()
    const done = importCosmetics(
      delivery(
        { ember: SPOILED.empty, bone: SPOILED.cut },
        {
          "xp-30": () => encodePng(EMBLEM.width, EMBLEM.height, new Uint8Array(EMBLEM.width * EMBLEM.height * 4)),
        },
      ),
      paths,
    )

    expect(done.finish.taken).toEqual([])
    expect(done.finish.refused.map(({ id }) => id)).toEqual(["ember", "bone"])
    expect(done.boost.taken).toEqual([])
    expect(done.boost.refused.map(({ id }) => id)).toEqual(["xp-30"])
    expect(readdirSync(join(paths.pictures!, "finishes"))).toEqual([])
    expect(readdirSync(join(paths.pictures!, "boosts"))).toEqual([])
    expect(json(join(paths.catalogues!, "finish-pictures.json"))).toEqual([])
    expect(json(join(paths.catalogues!, "boost-pictures.json"))).toEqual([])
  })

  it("forgets the pictures of the import before: what the delivery no longer gives keeps none, its scene stays", () => {
    const paths = output()
    importCosmetics(delivery({ ember: every.ember!, bone: every.bone! }, { "xp-30": emblem, "xp-60": emblem }), paths)
    const again = importCosmetics(delivery({ ember: every.ember! }, { "xp-30": emblem }), paths)

    expect(again.finish.missing).toEqual(FINISHES.filter((id) => id !== "ember"))
    expect(again.boost.missing).toEqual(["xp-60", "xp-180"])
    expect(readdirSync(join(paths.pictures!, "finishes"))).toEqual(["ember.png"])
    expect(readdirSync(join(paths.pictures!, "boosts"))).toEqual(["xp-30.png"])
    expect(json(join(paths.catalogues!, "finish-pictures.json"))).toEqual(["ember"])
    expect(json(join(paths.catalogues!, "boost-pictures.json"))).toEqual(["xp-30"])
    expect(readdirSync(join(paths.sources!, "boosts")).sort()).toEqual(["xp-30.bbmodel", "xp-60.bbmodel"])
  })

  it("refuses what the game does not know, an entry twice, a name that is not the game's, a file outside the delivery, one that is not a PNG, a delivery without its list, and a scene missing or not in English", () => {
    const spoiled = delivery({ ember: every.ember! }, { "xp-30": emblem })
    writeFileSync(join(spoiled, "finishes/finish-ember.png"), Buffer.from("not a png"))
    const ember = { id: "ember", name: "Braise", kind: "finish", file: "finishes/finish-ember.png" }

    expect(() =>
      importCosmetics(
        delivery(
          {},
          {},
          {
            listed: [{ ...ember, id: "lava", name: "Lave", file: "finishes/finish-lava.png" }],
          },
        ),
        output(),
      ),
    ).toThrow(/Unknown finish: lava/)
    expect(() =>
      importCosmetics(
        delivery(
          {},
          {},
          {
            listed: [{ id: "xp-600", name: "BOOST XP 10 H", kind: "boost", file: "boosts/boost-xp-600.png" }],
          },
        ),
        output(),
      ),
    ).toThrow(/Unknown boost: xp-600/)
    expect(() =>
      importCosmetics(
        delivery(
          every,
          {},
          {
            listed: [ember],
          },
        ),
        output(),
      ),
    ).toThrow(/Twice in the delivery: ember/)
    expect(() =>
      importCosmetics(
        delivery(
          { bone: every.bone! },
          {},
          {
            listed: [{ ...ember, name: "Braisse" }],
          },
        ),
        output(),
      ),
    ).toThrow(/says "Braisse", the game says "Braise"/)
    expect(() =>
      importCosmetics(
        delivery(
          {},
          {},
          {
            listed: [{ id: "xp-60", name: "BOOST XP 60 MIN", kind: "boost", file: "boosts/boost-xp-60.png" }],
          },
        ),
        output(),
      ),
    ).toThrow(/says "BOOST XP 60 MIN", the game says "BOOST XP 1 H"/)
    expect(() =>
      importCosmetics(
        delivery(
          {},
          {},
          {
            listed: [{ ...ember, file: "../elsewhere.png" }],
          },
        ),
        output(),
      ),
    ).toThrow(/Outside the delivery: ..\/elsewhere.png/)
    expect(() => importCosmetics(spoiled, output())).toThrow(/Not a PNG: finishes\/finish-ember.png/)
    expect(() => importCosmetics(folder("cosmetics-"), output())).toThrow(/ENOENT/)
    expect(() =>
      importCosmetics(
        delivery(
          { ember: every.ember! },
          {},
          {
            scene: () => null,
          },
        ),
        output(),
      ),
    ).toThrow(/ENOENT/)

    // What the repository holds is English: a French name in the scene keeps the whole delivery out.
    expect(() =>
      importCosmetics(
        delivery(
          { ember: every.ember! },
          {},
          {
            scene: () => JSON.stringify({ name: "Écusson" }),
          },
        ),
        output(),
      ),
    ).toThrow(/finish-ember.png: "Écusson" is not English/)
  })

  it("wants the folder of the delivery on the command line", () => {
    expect(() => execFileSync(process.execPath, ["--import", "./server/alias.ts", TOOL], { cwd: ROOT })).toThrow(/Missing the cosmetics folder/)
  })
})
