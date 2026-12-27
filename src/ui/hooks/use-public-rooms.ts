import { useEffect, useState } from 'react'

/** A game anybody can join, as the server lists the public ones. */
export interface PublicRoom {
  code: string
  players: number
  /** Wave under way, 0 while the squad waits in the lobby. */
  wave: number
  underway: boolean
}

/** Seconds between two reads of the list: it changes as squads come and go. */
const EVERY_MS = 5000

/**
 * The public games of the moment. Read at once, then again and again while a
 * screen asks for them; a server that cannot be reached leaves the last list.
 */
export function usePublicRooms(enabled = true) {
  const [rooms, setRooms] = useState<PublicRoom[]>([])
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (!enabled) return

    let live = true
    const timer = setInterval(() => void read(), EVERY_MS)
    const read = async () => {
      try {
        const response = await fetch('/api/sessions', {
          headers: { 'Cache-Control': 'no-store' },
        })

        if (!response.ok) throw new Error(`Status ${response.status}`)

        const list = (await response.json()) as { rooms?: PublicRoom[] }

        if (!live) return

        setRooms(Array.isArray(list.rooms) ? list.rooms : [])
        setFailed(false)
      } catch (error) {
        console.error('Cannot read the public games', error)
        if (live) setFailed(true)
      }
    }

    void read()

    return () => {
      live = false
      clearInterval(timer)
    }
  }, [enabled])

  return { rooms, failed }
}
