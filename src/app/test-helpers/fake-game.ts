// A game that refuses its methods once disposed, as the real one does: what the tests of the page create in its place.
import { GAME_STATES } from "@/game/core/constants"
import { EventBus } from "@/game/core/event-bus"

/** The games created, in order. */
export const games: FakeGame[] = []

export class FakeGame {
  disposed = false
  state: string = GAME_STATES.MENU
  events = new EventBus<string>()
  input = {
    setTouch: () => {},
    exitPointerLock: () => {},
    requestPointerLock: () => {},
  }
  viewMode = "third-person"
  progression = { wave: 0 }
  squad = {
    save: () => null,
  }
  link = null
  difficulty = { id: "normal" }
  readonly options: Record<string, unknown>

  constructor(options: Record<string, unknown>) {
    this.options = options
    games.push(this)
  }

  #alive() {
    if (this.disposed) throw new Error("Cannot use a disposed game")
  }

  applySettings() {
    this.#alive()
  }

  createHeroPreview() {
    this.#alive()
    return Promise.resolve({
      show: async () => {},
      dispose: () => {},
    })
  }

  playInterfaceSound() {
    this.#alive()
  }

  /** What the game was given of the profile since its creation. */
  readonly sets: unknown[][] = []

  setProgression(profile?: unknown, classKit?: unknown) {
    this.#alive()
    this.sets.push([profile, classKit])
  }

  start() {
    this.#alive()
  }

  dispose() {
    this.disposed = true
  }
}
