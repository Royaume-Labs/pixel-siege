/*
 * The shooting range of a map in a run: its lever works from the action key
 * for whoever stands by it, and every shot of the local player goes at the
 * targets. Each player plays their own.
 */
import type { Game } from "@/game/core/game"
import type { Player } from "@/game/entities/player/player"
import type { MapRange } from "@/game/render/map-view"
import type { Vec3 } from "@/game/weapons/types"

const ID = "range"

/** Wires the range to the game; `close` takes the lever away with the run. */
export const standRange = (game: Game, range: MapRange) => {
  const within = (player: Player) => range.canUse(player.position.x, player.position.z)

  game.interaction.register(ID, {
    enabled: ({ player }) => within(player),
    interact: () => {
      range.toggle()

      return true
    },
  })

  return {
    /** The lever within the reach of the player, as the interface shows it; `null` by none. */
    prompt: (
      player: Player,
    ): {
      raised: boolean
      score: number
    } | null => (within(player) ? { raised: range.raised, score: range.score } : null),
    /** The shot of the local player at the targets: its points, 0 for a miss. */
    shot: (from: Vec3, to: Vec3): number => {
      const [x, y, z] = [to.x - from.x, to.y - from.y, to.z - from.z]
      const reach = Math.hypot(x, y, z)

      return reach > 0 ? range.shoot(from.x, from.y, from.z, x / reach, y / reach, z / reach, reach) : 0
    },
    close: () => game.interaction.unregister(ID),
  }
}

export type StandingRange = ReturnType<typeof standRange>
