/*
 * Who sits in their pause menu. As in Black Ops II, the run stops once
 * everybody does: nobody is left to play it.
 */
import { seatOf } from "@/game/net/seats"

export interface PauseVote {
  /** The local player opens or leaves their pause menu. */
  setLocal(paused: boolean): void
  /** Another player does, by seat. */
  set(seat: number, paused: boolean): void
  /** A player left the session. */
  forget(seat: number): void
  get local(): boolean
  /** True when the local player and every other player are paused. */
  frozen(others: readonly { id: number }[]): boolean
}

export const createPauseVote = (): PauseVote => {
  const away = new Set<number>()
  let local = false

  return {
    setLocal: (paused) => void (local = paused),
    set: (seat, paused) => void (paused ? away.add(seat) : away.delete(seat)),
    forget: (seat) => void away.delete(seat),
    get local() {
      return local
    },
    // Alone, a pause is a pause: nothing to agree on.
    frozen: (others) => local && others.length > 0 && others.every(({ id }) => away.has(seatOf(id))),
  }
}
