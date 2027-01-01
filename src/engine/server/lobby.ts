/*
 * The ways into a squad game that failed: the hook answers a code, and the
 * page that shows it reads the line here.
 */

/** Why no squad was joined nor hosted, or why it left. */
export type LobbyError = "join" | "host" | "closed"

export const LOBBY_ERRORS: Readonly<Record<LobbyError, string>> = {
  join: "Impossible de rejoindre : code inconnu ou partie complète.",
  host: "Impossible d'héberger une partie.",
  closed: "Connexion à la partie perdue.",
}

/** The line of a failure of the lobby, as the player reads it; nothing without one. */
export const lobbyErrorLine = (error: LobbyError | null) => (error ? LOBBY_ERRORS[error] : "")
