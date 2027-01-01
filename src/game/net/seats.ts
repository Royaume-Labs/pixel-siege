/*
 * The seats of a session, as the server numbers them. The stand-in of a
 * player on another machine is an entity numbered one above their seat. The
 * local player is entity 1 whatever their seat: the session alone knows it.
 */

/** The seat of the player whose stand-in is entity `id`. */
export const seatOf = (id: number): number => id - 1

/** The number of the entity standing in for the player at `seat`. */
export const playerOfSeat = (seat: number): number => seat + 1
