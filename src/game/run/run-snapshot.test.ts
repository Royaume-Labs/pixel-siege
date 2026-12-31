import { describe, expect, it, vi } from "vitest"
import { createDamageSource } from "@/game/weapons/damage"
import { Zombie } from "@/game/entities/enemy/zombies/zombie"
import { GAME_STATES } from "@/game/core/constants"
import { Game } from "@/game/core/game"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { createStubInput } from "@/game/systems/player/player-test-world"
import type { CameraController } from "@/game/systems/camera/camera-controller"
import type { KingdomScene } from "@/game/world/royaume/plan"
import { World } from "@/game/world/world"
import { WAVES } from "@/game/data/waves"
import { round } from "@/shared/utils/math"
import { parseSavedGame, type SavedGame } from "@/shared/types/saved-game"

/** The kingdom with nothing built in it: the run has its stations and its chests, and builds in no time. */
const EMPTY_KINGDOM: KingdomScene = {
  props: [],
  roads: [],
  patches: [],
  glows: [],
  pools: [],
  trees: [],
}

const createGame = (seed = "SNAPSHOT") => {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  // Partial stub: only the members the game calls.
  const cameraController = { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
  const world = new World({
    generator: {
      generate: () => ({
        seedStr: "TEST",
        colliders: [],
        spawn: { x: 0, z: 0 },
        kingdom: EMPTY_KINGDOM,
      }),
    },
  }).regenerate("TEST")
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    input,
    cameraController: cameraController as unknown as CameraController,
    world,
    loadout: ["rifle", "pistol"],
    seed,
  })
  return { game, input }
}

const advance = (game: Game, seconds: number) => {
  for (let left = seconds; left > 0; left -= 0.05) game.update(0.05)
}

/** A save as the server hands it back: gone through JSON, and whole, as a page that closes may still send it. */
const travelled = (game: Game): SavedGame => {
  const text = JSON.stringify(game.squad.save())
  const saved = JSON.parse(text) as SavedGame

  expect(text.length).toBeLessThan(64 * 1024)
  expect(parseSavedGame(saved)).toEqual(saved)
  return saved
}

/** What the local player killed of the wave, as the break pays it. */
const takenUp = (game: Game) => ({
  player: game.player!.save(),
  progression: game.progression!.save(),
  offer: game.progression!.offer.map(({ id }) => id),
  choiceLeft: game.progression!.choiceLeft,
  enemies: game.enemySystem!.enemies.map((enemy) => enemy.save()),
  chests: game.loot!.chests.map(({ id, x, z, content, container }) => ({ id, x: round(x), z: round(z), content, ...container.save() })),
  pickups: game.loot!.pickups.map((pickup) => ({ ...pickup })),
  ground: game.groundWeapons!.items.map(({ runtime, x, y, z }) => ({
    ...runtime,
    tunes: { ...runtime.tunes },
    tags: { ...runtime.tags },
    x,
    y,
    z,
  })),
  stations: game.shop.stations.stations.map((station) => ({ ...station })),
  shop: game.shop.save(),
  chances: game.chances.save(),
  time: game.time,
  hurt: game.hurtCount,
  ownKills: game.ownKills,
  nightVision: game.nightVision,
  deadTimer: game.deadTimer,
})

/** Bring the whole wave at once, and kill it with the rifle of the player. */
const clearWave = (game: Game) => {
  const spots = Array.from({ length: WAVES.liveCap }, (_, index) => ({ x: 8 + (index % 8) * 0.5, z: 8 + Math.floor(index / 8) * 0.5, yaw: 0 }))
  const source = createDamageSource({ attacker: game.player!, weaponId: "rifle" })

  for (let round = 0; round < 10 && game.progression!.phase === "fighting"; round++) {
    game.progression!.surge(spots)

    for (const enemy of [...game.enemySystem!.enemies]) {
      while (enemy.alive) enemy.isAttacked(1e6, source)
    }

    game.update(0.05)
  }
}

describe("a run saved whole", () => {
  it("is put back as it was left in the middle of a wave, and goes on with the same draws", () => {
    const first = createGame()
    first.game.startRun("SAVED-1", { difficulty: "hard" })
    first.game.startWaves()
    first.input.down.add(INPUT_ACTIONS.FORWARD)
    first.input.look.x = 120
    advance(first.game, 12)
    first.input.down.clear()
    first.game.nightVision = true
    advance(first.game, 3)

    const before = takenUp(first.game)
    expect(before.enemies.length).toBeGreaterThan(3)

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed, { difficulty: saved.difficulty as "hard" })
    second.game.startWaves(saved)

    expect(second.game.state).toBe(GAME_STATES.PLAYING)
    expect(second.game.player!.weaponry.curW).toBe(first.game.player!.weaponry.curW)
    expect(takenUp(second.game)).toEqual(before)
    expect(second.game.enemySystem!.kills).toBe(first.game.enemySystem!.kills)
    expect(second.game.announcement?.wave).toBe(first.game.progression!.wave)
    // Every stream stands where it stood: the next draw is the one it would have been.
    expect(second.game.rng!.next()).toBe(first.game.rng!.next())
    expect(second.game.streams!.enemies.next()).toBe(first.game.streams!.enemies.next())
    expect(second.game.streams!.waves.next()).toBe(first.game.streams!.waves.next())
    expect(second.game.streams!.loot.next()).toBe(first.game.streams!.loot.next())

    advance(first.game, 15)
    advance(second.game, 15)

    expect(takenUp(second.game)).toEqual(takenUp(first.game))
  })

  it("finds the mods on offer again, the screen of the vote open, and the wave still to be paid", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    clearWave(first.game)

    expect(first.game.state).toBe(GAME_STATES.MODS)
    expect(first.game.progression!.offer).toHaveLength(WAVES.modChoices)
    expect(first.game.shop.save()).toMatchObject({
      unpaid: true,
      killed: { "zombie-standard": expect.any(Number) },
    })
    expect(first.game.ownKills).toBeGreaterThan(0)

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed, { difficulty: saved.difficulty as "normal" })
    second.game.startWaves(saved)

    expect(second.game.state).toBe(GAME_STATES.MODS)
    expect(takenUp(second.game)).toEqual(takenUp(first.game))
    // The wave that was finished is not said to start again.
    expect(second.game.announcement).toBeNull()

    // The choice closes on the break, where the stations stand until the next wave.
    second.game.chooseMod(second.game.progression!.offer[0]!.id)
    advance(second.game, 1)
    first.game.chooseMod(first.game.progression!.offer[0]!.id)
    advance(first.game, 1)

    expect(second.game.progression!.phase).toBe("break")
    expect(second.game.shop.stations.stations.length).toBeGreaterThan(0)
    expect(takenUp(second.game)).toEqual(takenUp(first.game))
  })

  it("keeps the stations of a break standing where they stood, and the rest of the break to live", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    clearWave(first.game)
    first.game.chooseMod(first.game.progression!.offer[0]!.id)
    first.game.player!.addGuard(40)
    advance(first.game, 7)
    const stations = first.game.shop.stations.stations.length
    expect(stations).toBeGreaterThan(0)

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    expect(second.game.shop.stations.stations).toEqual(first.game.shop.stations.stations)
    expect(second.game.world.colliders).toHaveLength(stations)
    expect(second.game.progression!.breakLeft).toBe(first.game.progression!.breakLeft)
    expect(second.game.player!.guard).toBe(40)
  })

  it("gives back a shield with its fraction, which takes its share of the next blow", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    first.game.player!.addGuard(40.5)

    const saved = travelled(first.game)
    expect(saved.guard).toBe(40.5)

    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    expect(second.game.player!.guard).toBe(40.5)

    // A blow that lands: neither the grace of the start nor a shield of their own stands.
    const player = second.game.player!
    player.invuln = 0
    player.shieldT = 0
    player.isAttacked(40.25)
    expect(player.guard).toBe(0.25)
    expect(player.hp).toBe(first.game.player!.hp)
  })

  it("gives back the weapon in hand and the weapons lying on the ground, their sizes as their mods made them", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()

    for (let level = 0; level < 3; level++) first.game.progression!.applyMod("bigmag")

    first.game.player!.weaponry.select(1)
    first.game.player!.supplies = { grenade: 2, medkit: 1 }
    const lying = first.game.weaponRegistry.createInstance("shotgun", { rarityIdx: 2, mods: first.game.player!.mods })
    lying.tune("damage", first.game.player!.mods)
    first.game.groundWeapons!.add(lying, 3, 0, -4)

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    const { weaponry } = second.game.player!
    const sizes = (game: Game) => game.player!.weaponry.weapons.map((weapon) => [weapon!.id, weapon!.ammoMax, weapon!.magSize])

    expect(weaponry.curW).toBe(1)
    expect(weaponry.current!.id).toBe("pistol")
    expect(sizes(second.game)).toEqual(sizes(first.game))
    expect(weaponry.current!.ammoMax).toBeGreaterThan(96)
    expect(second.game.player!.supplies).toEqual({ grenade: 2, medkit: 1 })
    const [ground] = second.game.groundWeapons!.items
    expect([ground!.runtime.id, ground!.runtime.rarityIdx, ground!.runtime.tunes, ground!.x, ground!.z]).toEqual(["shotgun", 2, { damage: 1 }, 3, -4])
    // A mod improved is one entry, at its level.
    expect(second.game.player!.mods).toEqual(["bigmag:3"])
  })

  it("goes on opening a chest caught opening", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    const chest = first.game.loot!.chests.find(({ content }) => content.type === "points")!

    expect(first.game.loot!.open(chest)).toBe(true)
    expect(chest.container.state).toBe("opening")

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    const [back] = second.game.loot!.chests.filter(({ id }) => id === chest.id)
    expect(back!.container.state).toBe("opening")
    expect(back!.container.save().left).toBeGreaterThan(0)

    advance(first.game, 5)
    advance(second.game, 5)

    expect(takenUp(second.game).chests).toEqual(takenUp(first.game).chests)
    expect(back!.container.state).toBe("emptied")
  })

  it("keeps a player down with the second chance they were offered", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    first.game.player!.isAttacked(1e6)
    advance(first.game, WAVES.firstSpawnDelay + 4.5)

    expect(first.game.player!.alive).toBe(false)
    expect(first.game.chances.offer).not.toBeNull()

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    expect(takenUp(second.game)).toEqual(takenUp(first.game))
    expect(second.game.chances.offer!.left).toBe(first.game.chances.offer!.left)
    expect(second.game.player!.pending).toBe(true)
  })

  it("gives up nothing of a zombie torn and mid-blow", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    first.game.progression!.surge([{ x: 1.2, z: 0, yaw: 0 }])
    // Until the zombie throws a blow, and caught in the middle of it.
    const biting = () => first.game.enemySystem!.enemies.find((enemy): enemy is Zombie => enemy instanceof Zombie && enemy.attack !== null)

    for (let i = 0; i < 400 && !biting(); i++) first.game.update(0.05)

    const zombie = biting()!
    expect(zombie).toBeDefined()
    // Torn by hand: the blow is the zombie's own.
    zombie.wound({ zone: "armLeft", x: 0.2, y: 0.8, z: -0.3 }, zombie.maxHp, {})
    expect(zombie.wounds.armLeft).toBe(true)

    const saved = travelled(first.game)
    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    expect(takenUp(second.game).enemies).toEqual(takenUp(first.game).enemies)
    const back = second.game.enemySystem!.enemies.find((enemy) => enemy.id === zombie.id)!
    expect(back.wounds.armLeft).toBe(true)
    expect(back).toBeInstanceOf(Zombie)
    expect((back as Zombie).attackName).toBe(zombie.attackName)
    expect((back as Zombie).elapsed).toBe(zombie.elapsed)
  })
})

describe("a game saved before runs were kept whole", () => {
  it("goes on from the start of its wave, with what its player carried", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    advance(first.game, 10)
    const { state: _state, ...legacy } = first.game.squad.save()!

    expect(parseSavedGame(legacy)).toEqual(legacy)
    expect(legacy.wave).toBe(1)

    const second = createGame()
    second.game.startRun(legacy.seed)
    second.game.startWaves(legacy)

    expect(second.game.state).toBe(GAME_STATES.PLAYING)
    expect(second.game.progression!.phase).toBe("fighting")
    expect(second.game.enemySystem!.enemies).toHaveLength(0)
    expect(second.game.player!.weaponry.length).toBe(2)
    expect(second.game.loot!.chests).toHaveLength(first.game.loot!.chests.length)
  })

  it("leaves out what the game no longer has, and goes on", () => {
    const first = createGame()
    first.game.startRun()
    first.game.startWaves()
    first.game.progression!.surge([{ x: 1.2, z: 0, yaw: 0 }])
    advance(first.game, 3)
    const saved = travelled(first.game)

    saved.weapons.push({ id: "blaster-of-yore", rarity: 0, mag: 1, ammo: 1 })
    saved.mods.push("fire-of-yore")
    saved.state!.ground.push({ id: "blaster-of-yore", rarity: 0, mag: 1, ammo: 1, x: 0, y: 0, z: 0 })
    saved.state!.enemies.push({ ...saved.state!.enemies[0]!, id: 9999, kind: "zombie-of-yore" })
    const chest = saved.state!.chests[0]!
    chest.content = { type: "weapon", weaponId: "blaster-of-yore" }
    expect(parseSavedGame(saved)).toBe(saved)

    const second = createGame()
    second.game.startRun(saved.seed)
    second.game.startWaves(saved)

    expect(second.game.state).toBe(GAME_STATES.PLAYING)
    expect(second.game.player!.weaponry.weapons.map((weapon) => weapon?.id)).toEqual(["rifle", "pistol"])
    expect(second.game.player!.mods).toEqual([])
    expect(second.game.groundWeapons!.items).toHaveLength(0)
    expect(second.game.enemySystem!.enemies.map((enemy) => enemy.id)).not.toContain(9999)
    expect(second.game.loot!.chests.find(({ id }) => id === chest.id)!.content).toEqual({ type: "ammo" })
  })
})
