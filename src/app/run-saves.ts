import type { SavedGame } from '../shared/types/saved-game.ts'
import { deleteGame, saveGame } from '../ui/hooks/use-saved-games.ts'

export function reportSaveError(error: unknown) {
  console.error('Cannot reach the saved games', error)
}

/** The save of the run under way, on the server. */
export class RunSaves {
  /** `null` until the run is saved for the first time. */
  #id: string | null = null
  /** One after the other: two first saves would make two games. */
  #last: Promise<void> = Promise.resolve()

  /** A run starts, from the save `id` when it is resumed. */
  start(id: string | null) {
    this.#queue(async () => {
      this.#id = id
    })
  }

  keep(game: SavedGame) {
    this.#queue(async () => {
      this.#id = await saveGame(this.#id, game)
    })
  }

  /** A finished or abandoned run is not to be resumed. */
  forget() {
    this.#queue(async () => {
      const id = this.#id
      this.#id = null
      if (id) await deleteGame(id)
    })
  }

  #queue(write: () => Promise<void>) {
    this.#last = this.#last.then(write).catch(reportSaveError)
  }
}
