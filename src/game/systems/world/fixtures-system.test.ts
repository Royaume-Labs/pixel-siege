import { describe, expect, it, vi } from "vitest"
import { Game } from "@/game/core/game"
import { INPUT_ACTIONS } from "@/game/systems/input/input-bindings"
import type { CameraController } from "@/game/systems/camera/camera-controller"
import { createStubInput } from "@/game/systems/player/player-test-world"
import { turned } from "@/game/world/royaume/model-data"
import { Fixtures } from "@/game/world/royaume/fixtures"
import { royaumeFixtures } from "@/game/world/royaume/operation-royaume"
import { DEFAULT_MODE, mapForMode } from "@/game/world/maps"
import { World } from "@/game/world/world"
import { Player } from "@/game/entities/player/player"
import type { Link } from "@/game/systems/multiplayer/context"
import { hudReport } from "@/game/run/hud-report"

const map = mapForMode(DEFAULT_MODE)
const fixtures = royaumeFixtures

const createGame = () => {
  const input = createStubInput()
  input.consumeWeaponSlot = () => null
  input.consumeWheelSteps = () => 0
  // Partial stub: only the members the game calls.
  const cameraController = { reset: vi.fn(), setWorld: vi.fn(), setPlayer: vi.fn(), setZoom: vi.fn(), update: vi.fn(), addShake: vi.fn(), dispose: vi.fn() }
  const game = new Game({
    loop: { start: vi.fn(), stop: vi.fn() },
    input,
    cameraController: cameraController as unknown as CameraController,
    world: new World({ generator: map }),
    seed: "FIXTURES",
  })
  // On foot: the player stands at the arrival, outside the gate, and the first wave is on.
  game.startRun()
  game.startWaves()
  return game
}

const advance = (game: Game, seconds: number) => {
  for (let left = seconds; left > 0; left -= 0.05) game.update(0.05)
}

/** A link of a session that decides nothing more than the gate: the game asks it whether the squad is frozen, and tells it its frame. */
const linkOf = (role: "host" | "guest", others: readonly Player[], use = () => {}) =>
  ({
    role,
    others,
    use,
    frozen: () => false,
    update: () => {},
    act: () => {},
    setPaused: () => {},
    vote: () => {},
    call: () => {},
    dispose: () => {},
  }) as unknown as Link

/** The copy of the entrance's box the world holds. */
const entranceCopy = (game: Game) => {
  const { minx, maxx, minz, maxz } = fixtures.entrance.box

  return game.world.colliders.find((c) => c.minx === minx && c.maxx === maxx && c.minz === minz && c.maxz === maxz)!
}

/** A door of the map that stands shut, and where one stands to reach it. */
const shutDoor = () => {
  const index = fixtures.doors.findIndex((door) => door.goal === 0 && door.style !== 2)
  const door = fixtures.doors[index]!

  return {
    door,
    index,
    at: { x: door.x + turned(door.w / 2, 0.5, door.turn)[0], y: door.y, z: door.z + turned(door.w / 2, 0.5, door.turn)[1] },
  }
}

/** A whole pane of the map, and a shot that crosses it. */
const wholePane = () => {
  const pane = fixtures.panes.find((p) => !p.broken)!
  const [nx, nz] = turned(0, 1, pane.turn)
  const from = { x: pane.x + nx, y: pane.y + pane.h / 2, z: pane.z + nz }

  return {
    pane,
    rank: fixtures.panes.indexOf(pane),
    beam: {
      from,
      to: { x: from.x - nx * 2, y: from.y, z: from.z - nz * 2 },
    },
  }
}

describe("what moves in the buildings of the map", () => {
  it("keeps the great gate open while the squad is outside, and shuts it once everybody living is in", () => {
    const game = createGame()

    expect(game.player!.position.z).toBeGreaterThan(fixtures.gateZ)
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(true)
    expect(entranceCopy(game).alive).toBe(false)

    game.player!.position.x = map.resumeInside.x
    game.player!.position.z = map.resumeInside.z
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
    // The leaves take seconds to close: the box lives once they have.
    expect(entranceCopy(game).alive).toBe(false)
    advance(game, 6)
    expect(entranceCopy(game).alive).toBe(true)

    // Somebody still outside once the gate is shut: it does not open again, and they stand inside.
    const late = new Player({
      id: 2,
      events: game.events,
      position: { x: game.world.spawn.x, y: 0, z: game.world.spawn.z },
    })
    game.link = linkOf("host", [late])
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
    expect(late.position.z).toBeLessThan(fixtures.gateZ)
    expect(game.progression!.phase).toBe("fighting")

    // The dead are not waited for.
    const fallen = new Player({
      id: 3,
      events: game.events,
      position: { x: 0, y: 0, z: game.world.spawn.z },
    })
    fallen.alive = false
    game.link = linkOf("host", [fallen])
    advance(game, 0.2)
    expect(fixtures.entranceOpen).toBe(false)
  })

  it("opens the gate again at the end of the run, and the next run finds the map as it was built", () => {
    const game = createGame()
    game.player!.position.x = map.resumeInside.x
    game.player!.position.z = map.resumeInside.z
    advance(game, 6)
    expect(entranceCopy(game).alive).toBe(true)

    game.endRun()

    expect(fixtures.entranceOpen).toBe(true)

    game.returnToMenu()
    game.startRun()

    expect(entranceCopy(game).alive).toBe(false)
    expect(game.fixtures!.state()).toBe("")
  })

  it("swings the door within reach from the action key, and tells the player what the key will do", () => {
    const game = createGame()
    const { door, index, at } = shutDoor()
    const player = game.player!

    Object.assign(player.position, at)

    expect(game.fixtures!.prompt(player)).toMatchObject({ kind: "door", open: false })
    expect(hudReport(game).fixture).toEqual({ kind: "door", open: false })
    expect(game.interaction.interact(player, INPUT_ACTIONS.INTERACT)?.id).toBe("fixture")
    expect([door.goal, door.side]).toEqual([1, 1])
    expect(game.fixtures!.state()).toBe(`d${index}:1+`)
    expect(game.fixtures!.prompt(player)).toMatchObject({ kind: "door", open: true })

    game.interaction.interact(player, INPUT_ACTIONS.INTERACT)
    expect(door.goal).toBe(0)
  })

  it("breaks the pane a shot meets, and its state travels to another machine", () => {
    const game = createGame()
    const { pane, rank, beam } = wholePane()

    game.fixtures!.shoot([beam])
    expect(pane.broken).toBe(true)
    expect(game.fixtures!.state()).toBe(`p${rank}`)

    const elsewhere = new Fixtures()

    elsewhere.apply(game.fixtures!.state())
    expect(elsewhere.panes[rank]!.broken).toBe(true)
    expect(elsewhere.panes.filter((p) => p.broken).length).toBe(fixtures.panes.filter((p) => p.broken).length)
  })

  it("lets a zombie push a door open", () => {
    const game = createGame()
    const { door, at } = shutDoor()

    game.fixtures!.push(at.x, at.z)
    expect(door.goal).toBe(1)
  })

  it("decides nothing on a guest: it asks the host, and replays what the host says", () => {
    const game = createGame()
    const use = vi.fn()
    game.link = linkOf("guest", [], use)
    const { door, index, at } = shutDoor()
    const player = game.player!

    Object.assign(player.position, at)

    expect(game.interaction.interact(player, INPUT_ACTIONS.INTERACT)?.id).toBe("fixture")
    expect(use).toHaveBeenCalledOnce()
    expect(door.goal).toBe(0)

    game.fixtures!.replay(`d${index}:1+`)
    expect([door.goal, door.side]).toEqual([1, 1])
    advance(game, 1)
    expect(door.box.alive).toBe(false)

    // Inside, the first wave waiting: a guest would shut the gate, and does not; the host's word alone moves it.
    player.position.x = map.resumeInside.x
    player.position.z = map.resumeInside.z
    advance(game, 1)
    expect(fixtures.entranceOpen).toBe(true)
  })

  it("leaves the animation to the view of the map once it stands", () => {
    const game = createGame()
    const { door } = shutDoor()

    door.goal = 1
    game.fixtures!.drawn()
    advance(game, 2)
    expect(door.open).toBe(0)

    game.fixtures!.drawn(false)
    advance(game, 1)
    expect(door.open).toBe(1)
  })
})

describe("the state of what moves", () => {
  it("goes through a save and back, everything in place", () => {
    const first = new Fixtures()
    const door = first.doors.find((d) => d.goal === 0 && d.style !== 2)!
    const pane = first.panes.find((p) => !p.broken)!
    const [nx, nz] = turned(0, 1, pane.turn)

    first.use(door.x, door.z, door.y)
    first.shoot(pane.x + nx, pane.y + pane.h / 2, pane.z + nz, -nx, 0, -nz, 2)
    first.setEntrance(false)
    const state = first.state()

    const second = new Fixtures()
    second.apply(state, true)

    expect(second.state()).toBe(state)
    expect(second.doors.find((d) => d.x === door.x && d.z === door.z)!.open).toBe(1)
    expect(second.panes.find((p) => p.x === pane.x && p.z === pane.z)!.broken).toBe(true)
    expect(second.entranceOpen).toBe(false)
    expect(second.entrance.box.alive).toBe(true)
  })
})
