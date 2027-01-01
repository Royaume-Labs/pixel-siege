import { useEffect } from "react"
import { currentSettings, saveSettings } from "@/engine/game/use-settings"

const saveFullscreen = (fullscreen: boolean) => {
  const settings = currentSettings()
  saveSettings({
    ...settings,
    display: { ...settings.display, fullscreen },
  })
}

/** Follows the full screen switch of the settings, and the browser back. */
export const useFullscreen = (fullscreen: boolean) => {
  // Asked right after the click on the switch, as the browser requires.
  useEffect(() => {
    if (fullscreen === Boolean(document.fullscreenElement)) return

    const change = fullscreen ? document.documentElement.requestFullscreen?.() : document.exitFullscreen?.()
    // Refused after a reload: the switch then turns itself off.
    change?.catch(() => saveFullscreen(false))
  }, [fullscreen])

  // Escape or F11 leaves the full screen without the switch.
  useEffect(() => {
    const follow = () => saveFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener("fullscreenchange", follow)
    return () => document.removeEventListener("fullscreenchange", follow)
  }, [])
}
