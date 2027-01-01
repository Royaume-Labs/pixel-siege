import { useMemo, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { bestiaryEntries, isDiscovered } from "@/data/bestiary/entries"
import { CAREER } from "@/data/career"
import { TROPHIES } from "@/data/trophies"
import type { Figures } from "@/types/statistics"
import { Screen } from "@/components/layout/screen"
import { ScreenHeading } from "@/components/layout/screen-heading"
import { Panel } from "@/components/ui/panel"
import { Tabs } from "@/components/ui/tabs"
import { CareerPanel } from "@/features/statistics/career-panel"
import { LeaderboardPanel } from "@/features/statistics/leaderboard-panel"
import { PlayerCard } from "@/features/statistics/player-card"
import { SkillsPanel } from "@/features/statistics/skills-panel"
import { TrophiesPanel } from "@/features/statistics/trophies-panel"
import { ZombiesPanel } from "@/features/statistics/zombies-panel"

const SECTIONS = [
  {
    value: "career",
    label: "Carrière",
    icon: "chart",
    line: "Tout ce que le joueur a fait depuis son arrivée : les figures qui comptent, le détail, les armes favorites.",
  },
  { value: "zombies", label: "Zombies", icon: "skull", line: "Les zombies rencontrés, famille par famille, ceux mis bas le plus en tête." },
  { value: "skills", label: "Compétences", icon: "sword", line: "Ce que vaut la main du joueur avec chaque type d'arme, sur dix niveaux." },
  { value: "trophies", label: "Trophées", icon: "trophy", line: "Ce que le royaume récompense : obtenus, ou à combien de pas." },
  { value: "boards", label: "Classement", icon: "crown", line: "Où le joueur se tient dans le royaume, et les classements du jeu." },
] as const

type Section = (typeof SECTIONS)[number]["value"]

/** The statistics of the player: who they are and the five ways of reading what they did, one at a time. */
export const StatisticsScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const [section, setSection] = useState<Section>("career")
  const figures = useMemo<Figures>(
    () => ({
      career: CAREER,
      level: player.profile.standing.level,
      prestige: player.profile.standing.prestige,
      discovered: bestiaryEntries(player.bestiary).filter(isDiscovered).length,
      skins: player.owned.skins.length,
      pieces: player.owned.pieces.length,
    }),
    [player.profile.standing, player.bestiary, player.owned],
  )
  const trophies = useMemo<readonly [number, number]>(
    () => [TROPHIES.filter((trophy) => trophy.progress(figures) >= trophy.goal).length, TROPHIES.length],
    [figures],
  )
  const current = SECTIONS.find((entry) => entry.value === section) ?? SECTIONS[0]!

  return (
    <Screen label="Statistiques" padding="none" className="px-32 pt-24 pb-16">
      <ScreenHeading label="Statistiques" title={current.label} subtitle={current.line} />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(300*var(--ui-unit))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-24">
        <div className="scroll-quiet flex min-h-0 flex-col gap-16 overflow-y-auto">
          <Panel variant="raised" texture="dither" padding="sm" className="shrink-0">
            <Tabs label="Sections" look="rail" value={section} onValueChange={(value) => setSection(value as Section)} items={SECTIONS} />
          </Panel>
          <PlayerCard figures={figures} trophies={trophies} className="shrink-0" />
        </div>
        <Panel variant="raised" texture="dither" padding="none" className="min-h-0 overflow-hidden">
          <div className="scroll-quiet size-full overflow-y-auto p-24">
            {section === "career" ? <CareerPanel figures={figures} /> : null}
            {section === "zombies" ? <ZombiesPanel /> : null}
            {section === "skills" ? <SkillsPanel figures={figures} /> : null}
            {section === "trophies" ? <TrophiesPanel figures={figures} /> : null}
            {section === "boards" ? <LeaderboardPanel figures={figures} /> : null}
          </div>
        </Panel>
      </div>
    </Screen>
  )
}
