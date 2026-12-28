/*
 * A game as the server lists it to a browser: anybody's, the private ones
 * included. The games played with others belong to the server, never to a
 * player: this is how each finds them again.
 */

export interface ListedRoom {
  /** What tells one game from another in a list: the code where it may be known. */
  id: string
  /** The code to come back with; a private game keeps it from whoever never played in it. */
  code: string | null
  /** The browser asking played in it: it comes back, where another joins. */
  mine: boolean
  /** Listed to all with its code. */
  open: boolean
  players: number
  max: number
  /** Wave under way, 0 while the squad waits in the lobby. */
  wave: number
  underway: boolean
  /** Every player of the squad sits in their pause menu. */
  paused: boolean
  /** When the run started, in milliseconds; `null` in the lobby. */
  since: number | null
}
