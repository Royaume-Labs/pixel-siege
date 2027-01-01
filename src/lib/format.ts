const number = new Intl.NumberFormat("fr-FR").format
const compact = new Intl.NumberFormat("fr-FR", { notation: "compact", compactDisplay: "short", maximumFractionDigits: 1 })
const longDate = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long" })
const time = new Intl.DateTimeFormat("fr-FR", { timeStyle: "short" })

const pad = (seconds: number) => seconds.toString().padStart(2, "0")

/** The French separator of thousands, as a no-break space the display font shows whole: the narrow one it draws so tight that `1 284 500` reads `1284500`. */
export const formatNumber = (value: number) => number(Math.round(value)).replace(/\u202f/g, "\u00a0")

export const formatCompact = (value: number) => compact.format(value)

export const formatPercent = (share: number, digits = 0) => new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: digits }).format(share)

export const formatLongDate = (iso: string) => longDate.format(new Date(iso))

export const formatTime = (date: Date | number) => time.format(date)

export const formatClock = (totalSeconds: number) => `${Math.floor(totalSeconds / 60)}:${pad(Math.max(0, Math.round(totalSeconds % 60)))}`

export const formatDuration = (totalSeconds: number) => {
  const seconds = Math.max(0, Math.round(totalSeconds))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60
  if (days > 0) return `${days} j ${hours} h`
  if (hours > 0) return `${hours} h ${pad(minutes)} min`
  if (minutes > 0) return `${minutes} min ${pad(rest)} s`
  return `${rest} s`
}

export const formatAgo = (date: Date | number) => {
  const seconds = Math.max(0, Math.round((Date.now() - (typeof date === "number" ? date : date.getTime())) / 1000))
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days > 0) return `il y a ${days} j`
  if (hours > 0) return `il y a ${hours} h`
  if (minutes > 0) return `il y a ${minutes} min`
  return "à l'instant"
}

export const formatPlayTime = (totalMinutes: number) => {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = Math.round(totalMinutes % 60)
  return hours > 0 ? `${hours} h ${pad(minutes)}` : `${minutes} min`
}

export const plural = (count: number, [one, many]: readonly [string, string]) => (count > 1 ? many : one)

export const share = (value: number, max: number) => (max > 0 ? Math.max(0, Math.min(1, value / max)) : 0)

export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
