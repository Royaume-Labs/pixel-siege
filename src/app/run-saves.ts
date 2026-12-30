import type { SavedGame } from "@/shared/types/saved-game"
import { deleteGame, leaveGame, SaveHeld, saveGame, type SaveEntry } from "@/ui/hooks/use-saved-games"

export function reportSaveError(error: unknown) {
  console.error("Cannot reach the saved games", error)
}

/** The save of the run under way, on the server. */
export class RunSaves {
  /** `null` until the run is saved for the first time. */
  #id: string | null = null
  /** One after the other: two first saves would make two games. */
  #last: Promise<void> = Promise.resolve()
  /** A save is on its way to the server. */
  #busy = false
  /** The server refuses to keep this run: the player holds a save already. */
  #refused = false
  #held: ((held: SaveEntry) => void) | null = null

  /** Listens for the server refusing the run, with the save the player holds: the run is not to go on. */
  whenHeld(listener: ((held: SaveEntry) => void) | null) {
    this.#held = listener
  }

  /** A run starts, from the save `id` when it is resumed. */
  start(id: string | null) {
    this.#queue(async () => {
      this.#id = id
      this.#refused = false
    })
  }

  /** A run that writes nothing, for the tools of development: the save of the player stays as it is. */
  untracked() {
    this.#queue(async () => {
      this.#id = null
      this.#refused = true
    })
  }

  keep(game: SavedGame) {
    this.#queue(async () => {
      if (this.#refused) return

      try {
        this.#id = await saveGame(this.#id, game)
      } catch (error) {
        // One save per player: the run gives way to the one held, and is kept no more.
        if (!(error instanceof SaveHeld)) throw error

        this.#refused = true
        this.#held?.(error.held)
      }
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
