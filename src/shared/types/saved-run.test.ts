import { describe, expect, it } from "vitest"
import { parseSavedGame, parseSavedKit, type SavedGame } from "@/shared/types/saved-game"
import { parseSavedRun, type SavedEnemy, type SavedRun } from "@/shared/types/saved-run"

/** A run in the middle of its second wave, as a browser saves it. */
const run = (): SavedRun => {
  return {
    time: 954.5,
    hurt: 12,
    ownKills: 61,
    nightVision: true,
    deadTimer: 0,
    player: {
      x: -712.34,
      y: 1.2,
      z: 88.9,
      yaw: 3.14,
      pitch: -0.2,
      hp: 64,
      maxHp: 120,
      alive: true,
      pending: false,
      winds: 0,
      shieldT: 0,
      shieldCd: 3.5,
      invuln: 0,
      vy: 0,
      held: 0,
      dashCd: 0.4,
    },
    progression: {
      wave: 2,
      score: 1230,
      phase: "fighting",
      breakLeft: 0,
      queue: ["zombie-standard", "zombie-runner"],
      previous: ["zombie-standard"],
      timer: -0.5,
      pace: 3.2,
      victoryLeft: 9,
    },
    enemies: [
      enemy(),
      {
        ...enemy(),
        id: 1001,
        kind: "zombie-king",
        king: { stage: 1, guardT: 0, since: 120.5, next: "summon_horde" },
        blow: { clip: "phase_enrage", elapsed: 1.5 },
        wounds: {
          head: true,
          armLeft: false,
          armRight: true,
          legs: false,
          holes: [{ x: 0.1, y: 0.5, front: true }],
          taken: { armLeft: 0, armRight: 300, legs: 12.5 },
        },
      },
      { ...enemy(), id: 1002, kind: "zombie-tiger", delay: null, blow: undefined },
    ],
    chests: [
      {
        id: 1,
        x: 1.5,
        z: -2.5,
        style: "military",
        content: { type: "ammo" },
        state: "closed",
        left: 0,
      },
      {
        id: 2,
        x: 3,
        z: 4,
        style: "kingdom",
        content: { type: "weapon", weaponId: "rifle", rarity: 2 },
        state: "opening",
        left: 1.2,
      },
      {
        id: 3,
        x: 0,
        z: 0,
        style: "royal",
        content: { type: "points" },
        state: "emptied",
        left: 0,
      },
    ],
    pickups: [{ id: 9, kind: "health", x: 1, y: 0.5, z: 1, vx: -0.5, vy: 2, vz: 0.3, life: 30, grounded: false }],
    ground: [
      {
        id: "shotgun",
        rarity: 1,
        mag: 6,
        ammo: 30,
        magSize: 6,
        ammoMax: 48,
        tunes: { damage: 1 },
        tags: { boughtWave: 2 },
        x: 1,
        y: 0,
        z: 2,
      },
    ],
    stations: [],
    shop: {
      killed: { "zombie-standard": 40, "zombie-runner": 21 },
      unpaid: false,
      rerolls: { wave: 1, count: 1 },
    },
    chances: { bought: 0, givenUp: false, offerLeft: null },
    random: { combat: 3796240201, enemies: 2625546823, waves: 1832633411, loot: 3547032085 },
  }
}

const enemy = (): SavedEnemy => {
  return {
    id: 1000,
    kind: "zombie-standard",
    x: 12.3,
    y: 0,
    z: -45.6,
    yaw: 1.1,
    hp: 80,
    maxHp: 100,
    speed: 2.5,
    damage: 8,
    height: 1.8,
    spawnT: 0,
    spawnDuration: 2,
    attackCd: -0.3,
    touchCd: 0,
    avoidT: 0,
    avoidDir: -1,
    stuckT: 1.2,
    summonedBy: null,
    knock: { x: 1, z: -2, t: 0.3 },
    seq: 3,
  }
}

const game = (): SavedGame => {
  return {
    seed: "ROYAUME",
    difficulty: "normal",
    wave: 2,
    score: 1230,
    kills: 61,
    weapons: [
      {
        id: "rifle",
        rarity: 0,
        mag: 30,
        ammo: 240,
        tunes: {},
        tags: {},
        magSize: 30,
        ammoMax: 240,
      },
      { id: "axe", rarity: 0, mag: null, ammo: null, magSize: null, ammoMax: null },
    ],
    mods: ["bigmag:2"],
    guard: 25,
    supplies: { grenade: 2, medkit: 1 },
    state: run(),
  }
}

/** Whether the server keeps `value` exactly as it is. */
const kept = (value: unknown) => {
  const parsed = parseSavedGame(value)
  expect(parsed).toBe(value)
  return parsed !== null
}

describe("a game saved with its run whole", () => {
  it("is kept as it is, through JSON, and so is its run on its own", () => {
    const saved = JSON.parse(JSON.stringify(game()))
    expect(kept(saved)).toBe(true)
    expect(parseSavedRun(saved.state)).toBe(saved.state)
  })

  it("is kept whole at the top of what the game may hold", () => {
    const saved = game()
    saved.state!.enemies = Array.from({ length: 128 }, (_, index) => ({ ...enemy(), id: 1000 + index }))
    saved.state!.chests = Array.from({ length: 1024 }, (_, index) => ({
      id: index,
      x: 0,
      z: 0,
      style: "ordinary",
      content: { type: "ammo" },
      state: "closed",
      left: 0,
    }))
    saved.state!.progression.queue = Array.from({ length: 512 }, () => "zombie-runner")
    expect(kept(saved)).toBe(true)
  })

  it.each([
    ["a negative time", (run: SavedRun) => void (run.time = -1)],
    ["a count that is not whole", (run: SavedRun) => void (run.ownKills = 1.5)],
    ["a player without a slot", (run: SavedRun) => void (run.player.held = 1.5)],
    ["a player who is not said alive or dead", (run: SavedRun) => void ((run.player as { alive: unknown }).alive = "yes")],
    ["a phase that does not exist", (run: SavedRun) => void ((run.progression.phase as string) = "waiting")],
    ["a queue of anything", (run: SavedRun) => void (run.progression.queue = ["zombie", 7 as unknown as string])],
    ["an enemy without a kind", (run: SavedRun) => void (run.enemies[0]!.kind = "")],
    ["a wound that is not one", (run: SavedRun) => void (run.enemies[0]!.wounds = { head: "yes" } as unknown as SavedEnemy["wounds"])],
    ["too many enemies", (run: SavedRun) => void (run.enemies = Array.from({ length: 129 }, enemy))],
    ["a chest in a state of its own", (run: SavedRun) => void ((run.chests[0]!.state as string) = "gone")],
    ["a chest holding anything", (run: SavedRun) => void (run.chests[0]!.content = { type: "ammo", weaponId: 5 as unknown as string })],
    ["a weapon on the ground that is not one", (run: SavedRun) => void (run.ground[0]!.ammo = "lots" as unknown as number)],
    [
      "a receipt that is not kept",
      (run: SavedRun) =>
        void (run.ground[0]!.tags = {
          note: {},
        } as unknown as Record<string, number | string>),
    ],
    ["a king of no stage", (run: SavedRun) => void (run.enemies[1]!.king!.stage = -1)],
    ["a tiger woken for longer than a number", (run: SavedRun) => void ((run.enemies[2]!.delay as unknown as string) = "soon")],
    ["what the player killed, by anything", (run: SavedRun) => void (run.shop.killed = { "zombie-standard": -1 })],
    ["a stream that is not where it stands", (run: SavedRun) => void (run.random = { ...run.random, loot: 0.5 })],
    ["a draw that is missing", (run: SavedRun) => void delete (run.random as Partial<SavedRun["random"]>).combat],
  ])("is refused for %s", (_name, breakIt: (run: SavedRun) => void) => {
    const saved = game()
    breakIt(saved.state!)
    expect(parseSavedGame(saved)).toBeNull()
  })

  it("is refused as a whole when its run is not one", () => {
    const saved = game()
    expect(
      parseSavedGame({
        ...saved,
        state: { time: 1 },
      }),
    ).toBeNull()
  })
})

describe("a game saved before runs were kept whole", () => {
  it("is kept, with what its player carries", () => {
    const { state: _state, supplies, ...old } = game()
    expect(kept(old)).toBe(true)
    expect(kept({ ...old, supplies })).toBe(true)
    expect(
      kept({
        ...old,
        guests: [
          {
            weapons: [],
            mods: [],
            guard: 5,
          },
        ],
      }),
    ).toBe(true)
    expect(kept({ ...old, code: "BCDFG" })).toBe(true)
  })

  it("keeps a shield that kept the fraction of a blow, and refuses one that is not an amount", () => {
    const { state: _state, supplies, ...old } = game()
    const kit = { weapons: old.weapons, mods: old.mods }

    expect(kept({ ...old, supplies, guard: 80.5 })).toBe(true)
    expect(parseSavedKit({ ...kit, guard: 80.5 })).toEqual({ ...kit, guard: 80.5 })

    for (const guard of [-0.5, NaN, Infinity, "80", null]) {
      expect(parseSavedGame({ ...old, guard })).toBeNull()
      expect(parseSavedKit({ ...kit, guard })).toBeNull()
    }
  })

  it("is refused for supplies that are not counts", () => {
    expect(
      parseSavedGame({
        ...game(),
        supplies: { grenade: -1, medkit: 0 },
      }),
    ).toBeNull()
    expect(
      parseSavedKit({
        weapons: [],
        mods: [],
        guard: 0,
        supplies: { grenade: 1 },
      }),
    ).toBeNull()
  })

  it("keeps what is mounted on a weapon, an attachment a mount: the eleven mounts of the game whole, and refuses what no weapon holds", () => {
    const kit = {
      weapons: [{ id: "heavy-assault-rifle", rarity: 2, mag: 68, ammo: 240 }],
      mods: [],
      guard: 0,
    }
    const mounts = ["sight", "muzzle", "barrel", "underbarrel", "magazine", "rear-grip", "stock", "side", "fire", "comb", "buttplate"]
    const customised = { ...kit.weapons[0], attachments: Object.fromEntries(mounts.map((mount) => [mount, `${mount}-piece`])) }

    // A class customised on every mount is saved whole, and read back whole.
    expect(
      parseSavedKit({
        ...kit,
        weapons: [customised],
      }),
    ).toEqual({
      ...kit,
      weapons: [customised],
    })
    expect(
      parseSavedGame({
        ...game(),
        weapons: [customised],
      })?.weapons[0]?.attachments,
    ).toEqual(customised.attachments)

    // More mounts than any weapon has, an empty name, or a mount's name too long: not a weapon of the game.
    const beyond = Object.fromEntries(Array.from({ length: 17 }, (_, at) => [`mount-${at}`, "piece"]))
    expect(
      parseSavedKit({
        ...kit,
        weapons: [{ ...kit.weapons[0], attachments: beyond }],
      }),
    ).toBeNull()
    expect(
      parseSavedKit({
        ...kit,
        weapons: [
          {
            ...kit.weapons[0],
            attachments: { muzzle: "" },
          },
        ],
      }),
    ).toBeNull()
    expect(
      parseSavedKit({
        ...kit,
        weapons: [
          {
            ...kit.weapons[0],
            attachments: { "a-mount-name-far-too-long": "piece" },
          },
        ],
      }),
    ).toBeNull()
  })

  it("is refused for a weapon whose sizes are not counts", () => {
    const kit = {
      weapons: [{ id: "rifle", rarity: 0, mag: 30, ammo: 120 }],
      mods: [],
      guard: 0,
    }
    expect(parseSavedKit(kit)).toEqual(kit)
    expect(
      parseSavedKit({
        ...kit,
        weapons: [{ ...kit.weapons[0], magSize: null, ammoMax: null }],
      }),
    ).not.toBeNull()
    expect(
      parseSavedKit({
        ...kit,
        weapons: [{ ...kit.weapons[0], ammoMax: Infinity }],
      }),
    ).toBeNull()
    expect(
      parseSavedKit({
        ...kit,
        weapons: [{ ...kit.weapons[0], magSize: -1 }],
      }),
    ).toBeNull()
    expect(
      parseSavedKit({
        ...kit,
        mods: [""],
      }),
    ).toBeNull()
    expect(parseSavedGame({ ...game(), state: undefined, code: 23456 })).toBeNull()
  })
})
