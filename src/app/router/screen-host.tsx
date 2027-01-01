import { Suspense, useEffect, useState, useTransition } from "react"
import { Screen } from "@/components/layout/screen"
import { Spinner } from "@/components/ui/spinner"
import { useDocumentTitle } from "@/hooks/use-browser"
import { screenOf } from "@/app/router/screens"
import { pathOf, useNavigation } from "@/app/router/navigation"
import { SCREEN_COMPONENTS } from "@/app/router/screen-registry"

/** The page while a screen loads: a spinner and its name, on the screen's frame. */
export const ScreenLoading = () => (
  <Screen label="Chargement" className="items-center justify-center">
    <div className="flex flex-col items-center gap-16 text-text-dim">
      <Spinner />
      <span className="font-display text-lg tracking-[var(--track)] uppercase">Chargement</span>
    </div>
  </Screen>
)

/** Shows the screen of the address as a page: the one on stage stays until the next is ready, and the next fades in. */
export const ScreenHost = () => {
  const { screen, params } = useNavigation()
  const [stage, setStage] = useState({ screen, params })
  const [, startTransition] = useTransition()
  const definition = screenOf(screen)

  useDocumentTitle(`${definition.title} · Pixel Siege 3D`)

  const address = pathOf(screen, params)
  useEffect(() => {
    if (address === pathOf(stage.screen, stage.params)) return
    // A transition keeps the page on stage while the next one loads: no loader between two pages.
    startTransition(() => setStage({ screen, params }))
  }, [address, screen, params, stage, startTransition])

  const Current = SCREEN_COMPONENTS[stage.screen]
  return (
    <div className="relative min-h-0 overflow-hidden">
      <div key={stage.screen} className="absolute inset-0 flex animate-fade-in flex-col">
        <Suspense fallback={<ScreenLoading />}>
          <Current params={stage.params} />
        </Suspense>
      </div>
    </div>
  )
}
