import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react"
import type { HudZone } from "@/types/hud"

/** What the pause shows: its menu, or one of the pages of the menus standing over the game. */
export type PausePage = "menu" | "settings" | "loadout" | "updates" | "hud"

export interface PauseState {
  open: boolean
  page: PausePage
  /** The zone of the HUD under the hand while it is arranged. */
  zone: HudZone | null
  /** Opens the pause on its menu, or straight on a page. */
  show: (page?: PausePage) => void
  go: (page: PausePage) => void
  /** One step back: a page to the menu, the menu to the game. */
  back: () => void
  hide: () => void
  selectZone: (zone: HudZone | null) => void
}

const PauseContext = createContext<PauseState | null>(null)

/** The pause of a run: open over the game, it holds the pages of the menus without leaving the run, and Escape walks back one step at a time. */
export const PauseProvider = ({ children }: { children: ReactNode }) => {
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<PausePage>("menu")
  const [zone, setZone] = useState<HudZone | null>(null)
  const show = useCallback((at: PausePage = "menu") => {
    setPage(at)
    setOpen(true)
  }, [])
  const go = useCallback((at: PausePage) => setPage(at), [])
  const back = useCallback(() => {
    if (page === "menu") {
      setOpen(false)
      setZone(null)
    } else setPage("menu")
  }, [page])
  const hide = useCallback(() => {
    setOpen(false)
    setZone(null)
  }, [])
  const selectZone = useCallback((at: HudZone | null) => setZone(at), [])
  const state = useMemo<PauseState>(() => ({ open, page, zone, show, go, back, hide, selectZone }), [open, page, zone, show, go, back, hide, selectZone])
  return <PauseContext.Provider value={state}>{children}</PauseContext.Provider>
}

export const usePause = () => {
  const pause = useContext(PauseContext)
  if (!pause) throw new Error("usePause needs a PauseProvider")
  return pause
}
