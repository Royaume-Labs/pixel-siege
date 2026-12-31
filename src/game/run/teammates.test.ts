import { describe, expect, it, vi } from "vitest"

import type { Game } from "@/game/core/game"
import { EventBus } from "@/game/core/event-bus"
import type { SkinLoadout } from "@/game/data/skins"
import { Player } from "@/game/entities/player/player"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { SceneManager } from "@/game/render/scene-manager"
import { SoldierView } from "@/game/render/soldier-view"
import { playerRow, remotePlayer } from "@/game/systems/multiplayer/rows"
import { Teammates } from "@/game/run/teammates"

/** A seat is a player number minus one. */
const SEAT_SKINS: Record<number, SkinLoadout> = {
  1: { rifle: "desert-royal", pistol: "classic" },
}

const standIn = (id: number) => {
  const player = new Player({ id, events: new EventBus() })
  player.look = { helmet: "gendarmerie_helmet_01" }
  return remotePlayer(id - 1, playerRow(player))
}

describe("Teammates", () => {
  it("gives each stand-in the skins of its seat and its look, and forgets them when they leave", async () => {
    const pipeline = await createTestModelFactory()

    const host = standIn(1)
    const guest = standIn(2)
    const newcomer = standIn(4)
    const sceneManager = new SceneManager()
    // Only what `Teammates` reads of the game.
    const game = {
      link: {
        others: [host, guest],
      },
      sceneManager,
      modelFactory: pipeline.modelFactory,
      views: {},
      session: {
        code: "ABCDE",
        skinsOf: (seat: number) => SEAT_SKINS[seat] ?? {},
      },
    } as unknown as Game
    const teammates = new Teammates(game)

    /** What each view is given before it draws its player. */
    const given: {
      player: Player
      skins: SkinLoadout
      look: Player["look"]
    }[] = []
    const update = SoldierView.prototype.update
    vi.spyOn(SoldierView.prototype, "update").mockImplementation(function (this: SoldierView, dt: number, player: Player) {
      given.push({ player, skins: this.skins, look: player.look })
      return update.call(this, dt, player)
    })

    teammates.update(0.016)
    given.length = 0
    teammates.update(0.016)

    const ofHost = given.filter(({ player }) => player === host)
    const ofGuest = given.filter(({ player }) => player === guest)
    expect(ofHost.length).toBeGreaterThan(0)
    expect(ofGuest.length).toBeGreaterThan(0)
    // The seat of the guest is 1: what the server said for it, and nothing else.
    for (const { skins } of ofGuest) expect(skins).toEqual(SEAT_SKINS[1])

    for (const { skins } of ofHost) expect(skins).toEqual({})

    for (const { player, look } of given) expect(look).toBe(player.look)

    // A seat the server said nothing of wears the base look.
    game.link = {
      others: [newcomer],
    } as unknown as Game["link"]
    given.length = 0
    teammates.update(0.016)
    expect(given).toHaveLength(1)
    expect(given[0]!.skins).toEqual({})

    // Gone from the session: no character left in the scene.
    game.link = {
      others: [],
    } as unknown as Game["link"]
    teammates.update(0.016)
    expect(sceneManager.children).toHaveLength(0)

    vi.restoreAllMocks()
    teammates.clear()
    pipeline.assetManager.dispose()
  })
})
