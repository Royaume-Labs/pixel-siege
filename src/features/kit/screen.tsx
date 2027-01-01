import { useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { Screen } from "@/components/layout/screen"
import { Heading } from "@/components/ui/heading"
import { Tabs } from "@/components/ui/tabs"
import { KitColors } from "@/features/kit/colors"
import { KitType } from "@/features/kit/type"
import { KitBadges, KitButtons, KitFields } from "@/features/kit/controls"
import { KitGame } from "@/features/kit/game"
import { KitIcons } from "@/features/kit/icons"
import { KitOverlays } from "@/features/kit/overlays"

const SECTIONS = [
  { id: "colors", label: "Couleurs", icon: "star" },
  { id: "type", label: "Typographie", icon: "news" },
  { id: "buttons", label: "Boutons", icon: "play" },
  { id: "badges", label: "Badges", icon: "check" },
  { id: "fields", label: "Contrôles", icon: "gear" },
  { id: "overlays", label: "Superpositions", icon: "crown" },
  { id: "game", label: "Jeu", icon: "rifle" },
  { id: "icons", label: "Icônes", icon: "target" },
] as const

const PAGES = {
  colors: KitColors,
  type: KitType,
  buttons: KitButtons,
  badges: KitBadges,
  fields: KitFields,
  overlays: KitOverlays,
  game: KitGame,
  icons: KitIcons,
}

/** The library as a screen: every token, every component, every state, for the review before the pages. */
export const KitScreen = (_props: ScreenComponentProps) => {
  const [page, setPage] = useState<string>("colors")
  const Page = PAGES[page as keyof typeof PAGES] ?? KitColors
  return (
    <Screen label="Kit UI" padding="none">
      <div className="grid min-h-0 flex-1 grid-cols-[calc(240*var(--ui-unit))_minmax(0,1fr)] gap-24 px-32 pt-24 pb-16">
        <aside className="flex flex-col gap-16">
          <Heading level={1} size="md" kicker="Design system" title="Kit UI" />
          <Tabs
            look="rail"
            label="Pages du kit"
            value={page}
            onValueChange={setPage}
            items={SECTIONS.map((section) => ({ value: section.id, label: section.label, icon: section.icon }))}
          />
        </aside>
        <div key={page} className="min-h-0 flex-1 animate-fade-in overflow-y-auto pr-8">
          <Page />
        </div>
      </div>
    </Screen>
  )
}
