import type { SavedGame } from '@/shared/types/saved-game'
import { deleteGame, leaveGame, saveGame } from '@/ui/hooks/use-saved-games'

export function reportSaveError(error: unknown) {
  console.error('Cannot reach the saved games', error)
}

/** The save of the run under way, on the server. */
export class RunSaves {
  /** `null` until the run is saved for the first time. */
  #id: string | null = null
  /** One after the other: two first saves would make two games. */
  #last: Promise<void> = Promise.resolve()
  /** A save is on its way to the server. */
  #busy = false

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

  /**
   * The run as its page is left: sent at once, to outlive the page. Nothing
   * goes while a save is on its way, which is a moment old at most.
   */
  leave(game: SavedGame | null) {
    const id = this.#id

    if (!game || !id || this.#busy) return

    this.#queue(() => leaveGame(id, game))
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
    const run = async () => {
      this.#busy = true

      try {
        await write()
      } finally {
        this.#busy = false
      }
    }

    this.#last = this.#last.then(run).catch(reportSaveError)
  }
}
