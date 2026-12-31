import { useEffect, useState } from "react"
import type { ListedRoom } from "@/shared/types/room"
import { playerKey } from "@/ui/hooks/use-lobby"

/** Seconds between two reads of the list: it changes as squads come and go. */
const EVERY_MS = 5000

/**
 * The games of the server, those of this browser marked as such. Read at once,
 * then again and again while a screen asks for them; a server that cannot be
 * reached leaves the last list.
 */
export const useRooms = (enabled = true) => {
  const [rooms, setRooms] = useState<ListedRoom[]>([])
  const [failed, setFailed] = useState(false)
  // Read once: the key is drawn for the browser, never through the render.
  const [player] = useState(playerKey)

  useEffect(() => {
    if (!enabled) return

    let live = true
    const read = async () => {
      try {
        const response = await fetch(`/api/sessions?player=${player}`, {
          headers: { "Cache-Control": "no-store" },
        })

        if (!response.ok) throw new Error(`Status ${response.status}`)

        const list = (await response.json()) as { rooms?: ListedRoom[] }

        if (!live) return

        setRooms(Array.isArray(list.rooms) ? list.rooms : [])
        setFailed(false)
      } catch (error) {
        console.error("Cannot read the games", error)
        if (live) setFailed(true)
      }
    }
    const timer = setInterval(() => void read(), EVERY_MS)

    void read()

    return () => {
      live = false
      clearInterval(timer)
    }
  }, [enabled, player])

  return { rooms, failed }
}
