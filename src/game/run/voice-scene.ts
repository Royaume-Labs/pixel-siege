/*
 * Where the voices of the game come from: what the local player hears and
 * where the others speak from.
 */
import type { VoiceScene } from "@/shared/types/voice"
import type { Game } from "@/game/core/game"

/** Where the local player hears from, and where the others speak from. */
export const voiceSceneOf = (game: Game): VoiceScene => {
  const { player, link } = game

  if (!player || !link) {
    return {
      listener: null,
      speakers: [],
    }
  }

  return {
    listener: { ...player.position, yaw: player.yaw },
    // A remote player is numbered after its place in the session, from 1.
    speakers: link.others.map((other) => ({ id: other.id - 1, ...other.position })),
  }
}
