import { WAVES } from "@/game/data/waves"
import { describe, expect, it, vi } from "vitest"
import { CORE_EVENTS, GAME_STATES } from "@/game/core/constants"
import type { HudUpdate } from "@/shared/types/hud"
import type { Wallet } from "@/shared/types/wallet"
import { Game } from "@/game/core/game"
import { World } from "@/game/world/world"
import { hashSeed, SeededRandom } from "@/game/core/rng"
import { WEAPON_EVENTS } from "@/game/weapons/weapon-events"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import { INPUT_EVENTS } from "@/game/systems/input/input-system"
import { createBoxWorld, createStubInput } from "@/game/systems/player/player-test-world"
import type { StubInput } from "@/game/systems/player/player-test-world"
import type { CameraController } from "@/game/systems/camera/camera-controller"

function createInput() {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  return input
}

function createCameraController() {
  return { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
}

function createGame(world = new World()) {
  const loop = { start: vi.fn(), stop: vi.fn() }
  const input = createInput()
  const cameraController = createCameraController()
  const game = new Game({
    loop,
    input,
    // Partial stub: only the members the game calls.
    cameraController: cameraController as unknown as CameraController,
    world,
    loadout: ["pistol"],
  })
  return { game, loop, input, cameraController }
}

function pressFire(game: Game, input: StubInput, dt = 0.016) {
  input.pressed.add(INPUT_ACTIONS.FIRE)
  input.down.add(INPUT_ACTIONS.FIRE)
  game.update(dt)
  input.down.delete(INPUT_ACTIONS.FIRE)
}

describe("Game combat runtime", () => {
  it("creates the combat stack and a seeded RNG on startRun", () => {
    const { game } = createGame()
    expect(game.combatSystem).toBeNull()
    expect(game.projectileSystem).toBeNull()
    expect(game.explosionSystem).toBeNull()
    expect(game.rng).toBeNull()

    game.startRun("alpha")

    expect(game.combatSystem).not.toBeNull()
    expect(game.projectileSystem).not.toBeNull()
    expect(game.explosionSystem).not.toBeNull()
    expect(game.rng).toBeInstanceOf(SeededRandom)

    const expected = new SeededRandom(hashSeed("combat:alpha"))
    expect(game.rng!.next()).toBe(expected.next())
    expect(game.rng!.next()).toBe(expected.next())
  })

  it("resets the seeded combat RNG identically for the same seed", () => {
    const first = createGame()
    const second = createGame()
    first.game.startRun("royaume-42")
    second.game.startRun("royaume-42")

    expect(first.game.rng!.next()).toBe(second.game.rng!.next())
    expect(first.game.rng!.next()).toBe(second.game.rng!.next())

    first.game.endRun()
    first.game.returnToMenu()
    first.game.startRun("royaume-42")
    const reference = new SeededRandom(hashSeed("combat:royaume-42"))
    expect(first.game.rng!.next()).toBe(reference.next())

    first.game.endRun()
    first.game.returnToMenu()
    first.game.startRun("other-seed")
    const other = new SeededRandom(hashSeed("combat:other-seed"))
    expect(first.game.rng!.next()).toBe(other.next())
  })

  it("gives a pistol of the loadout its 12/96 ammunition", () => {
    const { game } = createGame()

    game.startRun()

    const weaponry = game.player!.weaponry
    expect(weaponry.length).toBe(1)
    expect(weaponry.curW).toBe(1)
    const pistol = weaponry.current
    expect(pistol!.id).toBe("pistol")
    expect(pistol!.rarity.id).toBe("common")
    expect(pistol!.mag).toBe(12)
    expect(pistol!.ammo).toBe(96)
    expect(pistol!.definition.trigger.type).toBe("tap")
    expect(pistol!.definition.delivery.type).toBe("hitscan")
  })

  it("fires the starting pistol through input during game.update()", () => {
    const { game, input } = createGame()
    game.startRun()
    const fired: Record<string, unknown>[] = []
    game.events.on(WEAPON_EVENTS.FIRED, (payload: Record<string, unknown>) => fired.push(payload))

    game.update(0.016)
    expect(fired).toHaveLength(0)

    pressFire(game, input)

    expect(fired).toHaveLength(1)
    expect(fired[0]).toMatchObject({ player: game.player, weaponId: "pistol", rarity: "common", hit: false, spawned: false })
    expect(game.player!.weaponry.current!.mag).toBe(11)
    expect(game.player!.recoil).toBeGreaterThan(0)
    expect(game.player!.pitch).toBeGreaterThan(0)
    expect(game.player!.weaponry.fireCd).toBeGreaterThan(0)
    expect(input.pressed.size).toBe(0)
  })

  it("updates the camera zoom from the equipped weapon", () => {
    const { game, input, cameraController } = createGame()
    game.startRun()

    game.update(0.016)
    expect(cameraController.setZoom).toHaveBeenLastCalledWith(1)

    game.player!.weaponry.giveWeapon(game.weaponRegistry, "sniper")
    expect(game.player!.weaponry.current!.id).toBe("sniper")
    game.update(0.016)
    expect(cameraController.setZoom).toHaveBeenLastCalledWith(1)
    const down = input.isDown?.bind(input)
    input.isDown = (action: string) => action === INPUT_ACTIONS.AIM
    game.update(0.016)
    expect(cameraController.setZoom).toHaveBeenLastCalledWith(2.6)
    input.isDown = down!

    game.player!.weaponry.select(1)
    game.update(0.016)
    expect(cameraController.setZoom).toHaveBeenLastCalledWith(1)
  })

  it("spawns a rocket and resolves its impact through game.update()", () => {
    const { game, input, cameraController } = createGame()
    game.startRun()
    const fired: Record<string, unknown>[] = []
    const impacts: Record<string, unknown>[] = []
    const explosions: Record<string, unknown>[] = []
    game.events.on(WEAPON_EVENTS.FIRED, (payload: Record<string, unknown>) => fired.push(payload))
    game.events.on(WEAPON_EVENTS.PROJECTILE_IMPACTED, (payload: Record<string, unknown>) => impacts.push(payload))
    game.events.on(WEAPON_EVENTS.EXPLOSION, (payload: Record<string, unknown>) => explosions.push(payload))

    game.player!.weaponry.giveWeapon(game.weaponRegistry, "rocket")
    expect(game.player!.weaponry.current!.id).toBe("rocket")
    // Let the swap delay and the switch cooldown elapse.
    for (let i = 0; i < 6; i++) game.update(0.05)

    pressFire(game, input, 0.001)

    expect(fired).toHaveLength(1)
    expect(fired[0]).toMatchObject({ weaponId: "rocket", spawned: true })
    expect(game.projectileSystem!.projectiles).toHaveLength(1)
    const projectile = game.projectileSystem!.projectiles[0]
    expect(projectile.weaponId).toBe("rocket")
    expect(projectile.payloads.map((payload: { type: string }) => payload.type)).toEqual(["damage", "explode"])

    for (let i = 0; i < 200 && explosions.length === 0; i++) {
      game.update(0.05)
    }

    expect(impacts).toHaveLength(1)
    expect(impacts[0].weaponId).toBe("rocket")
    expect(explosions).toHaveLength(1)
    expect(explosions[0]).toMatchObject({ radius: 5.5, hits: 0, playerHit: false })
    expect(explosions[0].source).toMatchObject({ weaponId: "rocket", rarity: "common", damageType: "explosion" })
    expect((explosions[0].source as { attacker: unknown }).attacker).toBe(game.player)
    expect(game.projectileSystem!.projectiles).toHaveLength(0)
    expect(cameraController.addShake).toHaveBeenCalledWith(5.5 / 7)
  })

  it("tears the combat stack down on endRun, returnToMenu and dispose", () => {
    const { game } = createGame()
    game.startRun()
    const registry = game.weaponRegistry
    expect(registry.disposed).toBe(false)

    game.endRun()
    expect(game.state).toBe(GAME_STATES.END)
    expect(game.player).toBeNull()
    expect(game.movementSystem).toBeNull()
    expect(game.combatSystem).toBeNull()
    expect(game.projectileSystem).toBeNull()
    expect(game.explosionSystem).toBeNull()
    expect(game.rng).toBeNull()
    expect(game.weaponRegistry).toBe(registry)
    expect(registry.disposed).toBe(false)

    game.returnToMenu()
    expect(game.state).toBe(GAME_STATES.MENU)
    expect(game.combatSystem).toBeNull()
    expect(game.projectileSystem).toBeNull()
    expect(game.explosionSystem).toBeNull()
    expect(game.rng).toBeNull()

    game.startRun()
    expect(game.combatSystem).not.toBeNull()
    expect(game.rng).not.toBeNull()

    game.dispose()
    expect(game.disposed).toBe(true)
    expect(game.player).toBeNull()
    expect(game.combatSystem).toBeNull()
    expect(game.projectileSystem).toBeNull()
    expect(game.explosionSystem).toBeNull()
    expect(game.rng).toBeNull()
    expect(registry.disposed).toBe(true)
  })
})

describe("Game enemies", () => {
  it("wires enemies into combat and releases them with the run", () => {
    const { game, input } = createGame(createBoxWorld())
    game.startRun("alpha")
    const system = game.enemySystem!
    const { x, z } = game.player!.position
    const enemy = system.spawn("zombie-armored", { x, z: z - 3 })
    // Past its entrance.
    while (enemy.spawnT > 0) game.update(0.05)

    game.player!.yaw = 0
    game.player!.pitch = 0
    const before = enemy.hp
    pressFire(game, input)
    expect(enemy.hp).toBeLessThan(before)

    game.pause()
    game.abandonRun()
    expect(game.enemySystem).toBeNull()
    expect(system.enemies).toHaveLength(0)
  })

  it("hurts with a grenade a zombie still coming out of the ground", () => {
    const { game } = createGame(createBoxWorld())
    game.startRun("alpha")
    const { x, y, z } = game.player!.position
    const enemy = game.enemySystem!.spawn("zombie-standard", { x, z: z - 2 })
    expect(enemy.spawnT).toBeGreaterThan(0)

    const blast = game.explosionSystem!.explode({ x, y, z: z - 2, radius: 5, damageEnemies: 140, damagePlayer: 0, source: null })

    expect(blast.hits).toHaveLength(1)
    expect(blast.hits[0]!.damage).toBeGreaterThan(0)
  })
})

describe("Game progression", () => {
  it("starts waves on request only and resets them with the run", () => {
    const { game } = createGame(createBoxWorld())
    game.startRun("alpha")

    for (let i = 0; i < 40; i++) game.update(0.05)

    expect(game.enemySystem!.enemies).toHaveLength(0)

    game.startWaves()

    for (let i = 0; i < 40; i++) game.update(0.05)

    expect(game.progression!.wave).toBe(1)
    expect(game.enemySystem!.enemies.length).toBeGreaterThan(0)

    game.pause()
    game.abandonRun()
    game.startRun("alpha")
    expect(game.progression).toMatchObject({ wave: 0, score: 0, phase: "idle" })
    expect(game.loot!.chests).toHaveLength(0)
    expect(game.player!.mods).toEqual([])
  })
})

describe("Game run flow", () => {
  function startWaves() {
    const setup = createGame(createBoxWorld())
    const huds: HudUpdate[] = []
    setup.game.events.on<HudUpdate>(CORE_EVENTS.HUD_UPDATED, (hud) => huds.push(hud))
    setup.game.startRun("alpha", { difficulty: "easy" })
    setup.game.startWaves()
    return { ...setup, huds }
  }

  it("publishes the wave, then the mods to choose once it is cleared", () => {
    const { game, huds } = startWaves()
    game.update(0.05)
    expect(huds.at(-1)!.run).toMatchObject({ wave: 1, difficulty: "FACILE" })

    for (let i = 0; i < 8000 && game.state === GAME_STATES.PLAYING; i++) {
      for (const enemy of game.enemySystem!.enemies) enemy.isAttacked(1e6)

      game.player!.invuln = 1
      game.update(0.05)
    }

    expect(game.state).toBe(GAME_STATES.MODS)
    const { offer } = huds.at(-1)!.run!
    expect(offer).toHaveLength(3)

    game.chooseMod(offer[0].id)
    expect(game.state).toBe(GAME_STATES.PLAYING)
    expect(game.progression!.phase).toBe("break")

    for (let i = 0; i <= WAVES.breakTime / 0.05; i++) game.update(0.05)

    expect(game.progression!.wave).toBe(2)
  })

  it("offers a second chance when the player dies during the waves, and ends the run without it", () => {
    const { game, huds } = startWaves()
    game.player!.isAttacked(1e6)

    for (let i = 0; i < 90; i++) game.update(0.05)

    // Down, with the one second chance of the run on offer.
    expect(game.state).toBe(GAME_STATES.PLAYING)
    expect(game.chances.offer).not.toBeNull()

    game.chances.decline()

    for (let i = 0; i < 400 && game.state === GAME_STATES.PLAYING; i++) {
      game.update(0.05)
    }

    expect(game.state).toBe(GAME_STATES.END)
    expect(huds.at(-1)!.run).toMatchObject({ victory: false, wave: 1 })
  })

  it("lets the pointer go while the second chance is on offer, and takes it back once paid", async () => {
    const { game, input } = startWaves()
    const exitPointerLock = vi.fn()
    const requestPointerLock = vi.fn()
    Object.assign(input, { exitPointerLock, requestPointerLock })

    game.player!.isAttacked(1e6)
    for (let i = 0; i < 90; i++) game.update(0.05)
    expect(game.chances.offer).not.toBeNull()
    expect(exitPointerLock).toHaveBeenCalledTimes(1)

    // The lock the game let go does not open the pause screen.
    game.events.emit(INPUT_EVENTS.POINTER_LOCK_LOST, {})
    expect(game.state).toBe(GAME_STATES.PLAYING)

    const pay = vi.fn(async () => "paid" as const)
    game.wallet = { enabled: true, pay } as unknown as Wallet

    // The key buys as the button does.
    input.pressed.add(INPUT_ACTIONS.JUMP)
    game.update(0.05)
    await vi.waitFor(() => expect(game.chances.offer).toBeNull())

    expect(pay).toHaveBeenCalledTimes(1)
    expect(game.player!.alive).toBe(true)
    expect(game.state).toBe(GAME_STATES.PLAYING)
    expect(requestPointerLock).toHaveBeenCalledTimes(1)

    // Down again: nothing left to buy, the run ends with the pointer free.
    game.player!.invuln = 0
    game.player!.isAttacked(1e6)
    for (let i = 0; i < 400 && game.state === GAME_STATES.PLAYING; i++) game.update(0.05)

    expect(game.state).toBe(GAME_STATES.END)
    expect(exitPointerLock).toHaveBeenCalledTimes(1)
  })

  it("keeps the run on the keys: reload gives the chance up", () => {
    const { game, input } = startWaves()
    game.player!.isAttacked(1e6)
    for (let i = 0; i < 90; i++) game.update(0.05)

    input.pressed.add(INPUT_ACTIONS.RELOAD)
    game.update(0.05)

    expect(game.chances.offer).toBeNull()
    expect(game.chances.left).toBe(0)
  })
})

describe("Game restarts", () => {
  it("leaves no listener behind after repeated runs", () => {
    const { game } = createGame(createBoxWorld())

    for (let run = 0; run < 3; run++) {
      game.startRun("alpha")
      game.startWaves()
      game.pause()
      game.abandonRun()
    }

    game.startRun("alpha")
    game.startWaves()
    const zombie = game.enemySystem!.spawn("zombie-armored", { x: 30, z: 0 })

    while (zombie.spawnT > 0) game.enemySystem!.update(0.05)

    zombie.isAttacked(1e6)
    // One listener each: one kill, one score, one pair of heavy drops.
    expect(game.enemySystem!.kills).toBe(1)
    expect(game.progression!.score).toBe(zombie.definition.score)
    expect(game.loot!.pickups.filter(({ kind }) => kind === "health").length).toBeLessThanOrEqual(2)
  })
})
