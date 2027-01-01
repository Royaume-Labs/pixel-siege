import { useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { navigate } from "@/app/router/navigation"
import { useToast } from "@/components/ui/toast-provider"
import { DIFFICULTIES, DIFFICULTY_LIST } from "@/data/difficulties"
import { MODES, facesOf, modesFor, previewOf } from "@/data/modes"
import { choiceOf } from "@/data/settings"
import type { GameMap, ModeId } from "@/types/modes"
import type { DifficultyId } from "@/types/releases"
import { Screen } from "@/components/layout/screen"
import { ScreenHeading } from "@/components/layout/screen-heading"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { FactList } from "@/components/ui/fact-list"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { DifficultyTile } from "@/components/game/difficulty-tile"
import { MapPanorama } from "@/components/game/map-panorama"
import { ModeCard } from "@/components/game/mode/card"
import { ModePreview } from "@/components/game/mode/preview"
import { cn } from "@/lib/cn"

const REGIONS: Readonly<Record<string, string>> = {
  auto: "Automatique · la plus proche",
  "eu-west": "Europe de l'Ouest · Paris",
  "eu-north": "Europe du Nord · Stockholm",
  "na-east": "Amérique du Nord · New York",
  "na-west": "Amérique du Nord · Oregon",
  asia: "Asie du Sud-Est · Singapour",
}

/** One map of the mode, as the owner describes it: its picture, its ground, its theme, what stands there. Beside its picture when it is alone, under it among others. */
const MapCard = ({ map, drawn, layout }: { map: GameMap; drawn: boolean; layout: "wide" | "column" }) => (
  <li
    className={cn(
      "px-block [--px-fill:var(--color-plate)] [--px-line:var(--color-line-strong)] px-notch",
      layout === "wide" ? "grid grid-cols-[minmax(0,6fr)_minmax(0,5fr)] items-center" : "flex flex-col",
    )}
  >
    <ModePreview pictures={[previewOf(map)]} name={map.name} className="aspect-video w-full [--px-fill:transparent] [--px-line:transparent]" />
    <div className="flex min-w-0 flex-col gap-8 p-16">
      <span className="flex items-center justify-between gap-8">
        <span className="font-display text-xl leading-none tracking-[var(--track-tight)] text-text uppercase">{map.name}</span>
        {drawn ? (
          <Badge tone="steel" look="outline">
            Tirée au sort
          </Badge>
        ) : null}
      </span>
      <span className="text-sm leading-relaxed text-text-dim">{map.theme}</span>
      <span className="flex items-center gap-8 font-mono text-xs text-text-faint">
        <PixelIcon name="map" className="shrink-0" />
        {map.playable}
      </span>
      <ul className="flex flex-wrap gap-6" aria-label="Environnement">
        {map.environment.map((thing) => (
          <li
            key={thing}
            className="px-block px-8 py-4 font-mono text-2xs text-text-dim [--px-fill:var(--color-bg-overlay)] [--px-line:var(--color-line)] px-notch"
          >
            {thing}
          </li>
        ))}
      </ul>
    </div>
  </li>
)

/** The ways to play with others, over the sky of the map: a mode among three (the rapid assault lives here alone), its map or its maps drawn by lot, the difficulty, the jump. */
export const MultiplayerScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [mode, setMode] = useState<ModeId>("kingdom")
  const [picked, setPicked] = useState<DifficultyId>("normal")
  const chosen = MODES[mode]
  const region = REGIONS[choiceOf(player.settings, "general.region")] ?? REGIONS.auto
  const many = chosen.maps.length > 1

  return (
    <Screen label="Multijoueur" padding="none" className="px-32 pt-24 pb-16">
      <MapPanorama key={chosen.maps[0]?.id} faces={facesOf(chosen.maps[0]!)} className="-z-10" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-void/60" />
      <span aria-hidden className="absolute inset-0 -z-10 bg-dither" />
      <ScreenHeading
        onBack={() => navigate("home")}
        backLabel="Retour à l'accueil"
        label="Multijoueur"
        title="Jouer à plusieurs"
        subtitle="Trois modes, à deux à douze. Le royaume ensemble, un assaut court dans le temple, ou escouade contre escouade."
      />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(460*var(--ui-unit))_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-24">
        <div role="radiogroup" aria-label="Mode de jeu" className="scroll-quiet flex min-h-0 flex-col gap-12 overflow-y-auto">
          {modesFor("multiplayer").map((entry) => (
            <ModeCard key={entry.id} mode={entry} selected={entry.id === mode} onSelect={() => setMode(entry.id)} />
          ))}
        </div>
        <Panel variant="plate" lift texture="dither" padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <div className="scroll-quiet flex min-h-0 flex-1 flex-col gap-16 overflow-y-auto p-20">
            <div className="flex flex-col gap-6">
              <Kicker tone="siege">{chosen.name}</Kicker>
              <p className="text-md leading-relaxed text-text-dim">{chosen.text}</p>
            </div>
            <ul className={many ? "grid grid-cols-3 gap-12" : "flex flex-col gap-12"}>
              {chosen.maps.map((map) => (
                <MapCard key={map.id} map={map} drawn={chosen.drawn} layout={many ? "column" : "wide"} />
              ))}
            </ul>
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-24">
              <div role="radiogroup" aria-label="Difficulté" className="grid grid-cols-2 gap-12">
                {DIFFICULTY_LIST.map((item) => (
                  <DifficultyTile
                    key={item.id}
                    difficulty={item}
                    selected={item.id === picked}
                    level={player.profile.standing.level}
                    onSelect={() => setPicked(item.id)}
                  />
                ))}
              </div>
              <FactList
                columns={1}
                facts={[
                  { label: "Vagues", value: chosen.waves === null ? "Sans vagues" : `${chosen.waves}` },
                  { label: "Joueurs", value: chosen.players },
                  { label: "Région", value: region, hint: "Réglée dans les paramètres" },
                  { label: "Score", value: `×${DIFFICULTIES[picked].scoreMul}` },
                ]}
              />
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-between gap-16 border-t-2 border-line p-20">
            <span className="text-sm text-text-dim">Vous serez l'hôte. Les autres rejoignent avec le code de la partie, une fois la salle ouverte.</span>
            <Button
              variant="primary"
              size="lg"
              icon="play"
              onClick={() => {
                player.startRun(picked, mode)
                toast({
                  kicker: "Multijoueur",
                  title: "La salle est ouverte",
                  detail: `${DIFFICULTIES[picked].label} · ${chosen.name}`,
                  tone: "siege",
                  icon: "users",
                })
                navigate("home")
              }}
            >
              Ouvrir la salle
            </Button>
          </div>
        </Panel>
      </div>
    </Screen>
  )
}
