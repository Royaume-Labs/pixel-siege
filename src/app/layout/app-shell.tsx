import { useEffect, type ReactNode } from "react"
import { Backdrop } from "@/components/layout/backdrop"
import { KeyHintsBar } from "@/components/layout/key-hints-bar"
import { useEscape } from "@/hooks/use-escape"
import { back, navigate, parsePath, pathOf, setFromBrowser, useNavigation } from "@/app/router/navigation"
import { ScreenHost } from "@/app/router/screen-host"
import { preloadScreens } from "@/app/router/screen-registry"
import { TopBar } from "@/app/layout/top-bar"
import { usePlayer } from "@/app/providers/player-provider"
import { flagOf } from "@/data/settings"
import { CURRENT_VERSION } from "@/data/releases"

/** The frame every screen lives in: the scene, the bar, the screen, the legend of the keys unless the player asked it away. */
export const AppShell = ({ children }: { children?: ReactNode }) => {
  const { history } = useNavigation()
  const { settings } = usePlayer()
  useEscape(back)

  useEffect(() => {
    window.addEventListener("popstate", setFromBrowser)
    // The address says what is shown: a path that is no screen shows the home, and reads so.
    const { screen, params } = parsePath(window.location.pathname)
    if (window.location.pathname !== pathOf(screen, params)) window.history.replaceState(null, "", pathOf(screen, params))
    preloadScreens()
    return () => window.removeEventListener("popstate", setFromBrowser)
  }, [])

  return (
    <div className="relative grid h-full grid-cols-[minmax(0,1fr)] grid-rows-[var(--bar-height)_minmax(0,1fr)_auto]">
      <Backdrop />
      <TopBar />
      <ScreenHost />
      {flagOf(settings, "ui.hints") ? (
        <KeyHintsBar
          hints={[
            {
              keys: ["←", "→"],
              label: "Navigation",
            },
            {
              keys: ["Échap"],
              label: history.length > 0 ? "Retour" : "Accueil",
            },
          ]}
          right={
            <>
              <span>Opération Royaume</span>
              <a
                href="/updates"
                className="text-text-dim hover:text-text"
                onClick={(event) => {
                  event.preventDefault()
                  navigate("updates")
                }}
              >
                v{CURRENT_VERSION} · notes
              </a>
              {/* The kit shows the interface, and the mock its HUD, to whoever builds them: neither is a page of the game. */}
              {import.meta.env.DEV ? (
                <>
                  <a
                    href="/kit"
                    className="hover:text-text"
                    onClick={(event) => {
                      event.preventDefault()
                      navigate("kit")
                    }}
                  >
                    Kit UI
                  </a>
                  <a
                    href="/hud"
                    className="hover:text-text"
                    onClick={(event) => {
                      event.preventDefault()
                      navigate("hud")
                    }}
                  >
                    HUD
                  </a>
                </>
              ) : null}
            </>
          }
        />
      ) : null}
      {children}
    </div>
  )
}
