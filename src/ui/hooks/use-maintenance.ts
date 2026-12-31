import { useEffect, useState } from "react"

/** Seconds between two reads of the maintenance state. */
const POLL_MS = 15_000

/** Whether the server has closed the game to players. */
export const useMaintenance = () => {
  const [enabled, setEnabled] = useState(false)

  useEffect(() => {
    const read = () =>
      void fetch("/api/maintenance", { signal: AbortSignal.timeout(5000) })
        .then((answer) => (answer.ok ? answer.json() : { enabled: false }))
        .then(({ enabled }) => setEnabled(Boolean(enabled)))
        .catch(() => undefined)

    read()
    const timer = setInterval(read, POLL_MS)
    return () => clearInterval(timer)
  }, [])

  return enabled
}
