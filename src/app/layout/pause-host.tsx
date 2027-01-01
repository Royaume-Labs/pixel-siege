import { useEffect } from "react"
import { usePause } from "@/app/providers/pause-provider"
import { overlaysExcept, popOverlay, pushOverlay } from "@/hooks/use-escape"
import { SettingsPage } from "@/features/settings/page"
import { LoadoutPage } from "@/features/loadout/page"
import { UpdatesPage } from "@/features/updates/page"
import { HudDock } from "@/features/hud/dock"
import { PauseMenu } from "@/features/pause/menu"

const PAUSE = Symbol("pause")

/** The pause over everything, the game included: its menu, and the pages of the menus it holds without leaving the run. Escape walks back one step at a time, unless a dialog stands above. */
export const PauseHost = () => {
  const pause = usePause()
  const { open, back } = pause

  useEffect(() => {
    if (!open) return
    pushOverlay(PAUSE)
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented || overlaysExcept(PAUSE) > 0) return
      event.preventDefault()
      back()
    }
    document.addEventListener("keydown", onKey)
    return () => {
      popOverlay(PAUSE)
      document.removeEventListener("keydown", onKey)
    }
  }, [open, back])

  if (!open) return null
  return (
    <PauseMenu
      page={pause.page}
      onGo={pause.go}
      onClose={pause.hide}
      pages={{
        settings: <SettingsPage onBack={back} />,
        loadout: <LoadoutPage onBack={back} />,
        updates: <UpdatesPage onBack={back} />,
        hud: <HudDock onDone={back} />,
      }}
    />
  )
}
