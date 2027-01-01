import { afterAll, beforeAll, describe, expect, it } from "vitest"

import { EventBus } from "@/game/core/event-bus"
import { Player } from "@/game/entities/player/player"
import { createTestModelFactory } from "@/game/render/model-test-helper"
import { SoldierView } from "@/game/render/soldier-view"

let pipeline: Awaited<ReturnType<typeof createTestModelFactory>>

beforeAll(async () => {
  pipeline = await createTestModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

const standIn = () => new Player({ id: 2, events: new EventBus() })

const remoteView = async () => {
  const view = new SoldierView({ modelFactory: pipeline.modelFactory, remote: true })
  await view.load()
  return view
}

describe("a soldier of another machine", () => {
  it("glides toward where its player stands, instead of stepping there", async () => {
    const view = await remoteView()

    const player = standIn()
    player.position.x = 0
    view.update(1 / 60, player)

    player.position.x = 3
    view.update(1 / 60, player)

    const drawn = view.thirdPerson!.root.position.x
    expect(drawn).toBeGreaterThan(0)
    expect(drawn).toBeLessThan(3)
    view.dispose()
  })

  it("is placed at once where its player appears far away", async () => {
    const view = await remoteView()

    const player = standIn()
    player.position.x = 0
    view.update(1 / 60, player)

    player.position.x = 40
    view.update(1 / 60, player)

    expect(view.thirdPerson!.root.position.x).toBe(40)
    view.dispose()
  })

  it("stays whole in third person when its player is down", async () => {
    const view = await remoteView()

    const player = standIn()
    player.alive = false

    view.update(1 / 60, player)

    expect(view.thirdPerson!.root.visible).toBe(true)
    expect(view.firstPerson!.root.visible).toBe(false)
    view.dispose()
  })
})
