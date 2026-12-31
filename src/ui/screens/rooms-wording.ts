import type { ListedRoom } from "@/shared/types/room"

const formatNumber = new Intl.NumberFormat("fr-FR").format

/** How long a game has been under way, said shortly. */
export const sinceWording = (since: number, now: number): string => {
  const minutes = Math.max(0, Math.floor((now - since) / 60_000))

  if (minutes < 1) return "depuis un instant"
  if (minutes < 60) return `depuis ${formatNumber(minutes)} min`

  const hours = Math.floor(minutes / 60)

  if (hours < 24) return minutes % 60 ? `depuis ${formatNumber(hours)} h ${formatNumber(minutes % 60)}` : `depuis ${formatNumber(hours)} h`

  return `depuis ${formatNumber(Math.floor(hours / 24))} j`
}

/** What a game is doing: waiting for its squad, fighting a wave, or paused. */
export const stateWording = ({ underway, paused, wave }: Pick<ListedRoom, "underway" | "paused" | "wave">): string => {
  if (!underway) return "en attente"

  const fighting = `vague ${formatNumber(wave)}`

  return paused ? `en pause, ${fighting}` : fighting
}
