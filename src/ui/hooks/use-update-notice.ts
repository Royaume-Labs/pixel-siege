import { useEffect, useState } from "react"

/** Seconds between two reads of the deployment notice. */
const POLL_MS = 5_000

/**
 * Whether a deployment has been announced while this page was open. Once
 * seen, the notice stays until the page reloads: the old client runs the old code.
 */
export const useUpdateNotice = () => {
  const [noticed, setNoticed] = useState(false)

  useEffect(() => {
    let left = false
    const read = () =>
      void fetch("/api/update-notice", { signal: AbortSignal.timeout(5000) })
        .then((answer) => (answer.ok ? (answer.json() as Promise<{ active?: boolean }>) : null))
        .then((body) => {
          if (!left && body?.active) setNoticed(true)
        })
        .catch(() => undefined)

    read()
    const timer = setInterval(read, POLL_MS)
    return () => {
      left = true
      clearInterval(timer)
    }
  }, [])

  return noticed
}
