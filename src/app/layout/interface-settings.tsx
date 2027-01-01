import { useEffect } from "react"
import { usePlayer } from "@/app/providers/player-provider"
import { figureOf, flagOf } from "@/data/settings"

const MOTION = ["--duration-instant", "--duration-fast", "--duration", "--duration-slow", "--duration-screen", "--duration-panorama"] as const

/** What the settings change on the interface itself: the unit everything is measured in, the opacity of what floats above the scene, and the motion of the menus once asked reduced. */
export const InterfaceSettings = () => {
  const { settings, setSetting } = usePlayer()
  const scale = figureOf(settings, "ui.scale") / 100
  const plate = figureOf(settings, "ui.plateOpacity") / 100
  const reduced = flagOf(settings, "a11y.reduceMotion")

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty("--ui-scale", String(scale))
    root.style.setProperty("--plate-alpha", String(plate))
    for (const token of MOTION) root.style.setProperty(token, reduced ? "0s" : "")
  }, [scale, plate, reduced])

  // The player leaves the whole screen by Escape or F11 as well: the setting then says what is.
  useEffect(() => {
    const changed = () => setSetting("display.fullscreen", document.fullscreenElement !== null)
    document.addEventListener("fullscreenchange", changed)
    return () => document.removeEventListener("fullscreenchange", changed)
  }, [setSetting])

  return null
}
