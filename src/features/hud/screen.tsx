import { useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { choiceOf } from "@/data/settings"
import { bestiaryEntries, isDiscovered, modelOf } from "@/data/bestiary/entries"
import { hudHiddenZones } from "@/data/hud"
import { Screen } from "@/components/layout/screen"
import { IconButton } from "@/components/ui/icon-button"
import { Chip } from "@/components/ui/chip"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { Switch } from "@/components/ui/switch"
import { HUD_CROSSHAIRS, Hud } from "@/components/game/hud/hud"
import { PreviewSlot } from "@/engine/preview-slot"
import { PauseMenu } from "@/features/pause/menu"
import { HudLayoutTools } from "@/features/hud/layout-tools"
import { HudPresetDialog } from "@/features/hud/preset-dialog"
import { EXTRAS, SCENARIOS } from "@/features/hud/scenarios"
import type { HudZone } from "@/types/hud"
import { cn } from "@/lib/cn"

const LABEL = "font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase"

/** The mock of the HUD: the scene of the game behind, the HUD over it in the state chosen, the pause over that, and the tools to walk through the states and arrange the blocks. A page of development, never built. */
export const HudScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const [scenario, setScenario] = useState("fight")
  const [hit, setHit] = useState(false)
  const [pause, setPause] = useState(false)
  const [labels, setLabels] = useState(false)
  const [edit, setEdit] = useState(false)
  const [selected, setSelected] = useState<HudZone | null>(null)
  const [panel, setPanel] = useState(true)
  const [firstRun, setFirstRun] = useState(!player.hudChosen)
  const chosen = SCENARIOS[scenario] ?? SCENARIOS.fight!
  const preset = choiceOf(player.settings, "hud.preset")
  const snapshot = {
    ...chosen.snapshot,
    crosshair: { ...chosen.snapshot.crosshair, hit: hit || undefined },
    run: chosen.snapshot.run && pause ? { ...chosen.snapshot.run, breakSeconds: 12 } : chosen.snapshot.run,
    playersShown: chosen.snapshot.playersShown || preset === "full",
  }
  const met = bestiaryEntries(player.bestiary).filter(isDiscovered)
  const zombie = met[0]
  // Arranging the blocks takes the whole scene: the tools then stand under it, in a dock, never over it.
  const editing = edit && !pause

  return (
    <Screen label="HUD en jeu" padding="none" className="gap-16 px-32 pt-24 pb-16">
      <div>
        <Kicker tone="siege">Maquette · développement</Kicker>
        <h1 className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">Le HUD en jeu</h1>
        <p className="mt-6 text-md text-text-dim">
          {chosen.line} Il lit l'état que le jeu publie ({chosen.snapshot.run ? `vague ${chosen.snapshot.run.wave}` : "hors vague"}), et le réticule prend la
          couleur des paramètres.
        </p>
      </div>
      <div className={cn("flex min-h-0 flex-1 flex-col", editing && "gap-16")}>
        <div className="px-block relative min-h-0 flex-1 [--px-fill:var(--color-void)] [--px-line:var(--color-line-strong)] px-stair">
          <span aria-hidden className="absolute inset-0 bg-dither" />
          {zombie ? (
            <span className="absolute inset-0 opacity-50">
              <PreviewSlot
                kind="model"
                subject={{ path: modelOf(zombie.id), margin: 2.6 }}
                turntable="always"
                drag={false}
                label={`${zombie.name}, dans la scène`}
                fallback={null}
                className="size-full"
              />
            </span>
          ) : null}
          <span aria-hidden className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-void" />
          <Hud
            snapshot={snapshot}
            card={{
              name: player.profile.name,
              level: player.profile.standing.level,
              into: player.profile.standing.into / Math.max(1, player.profile.standing.needed),
            }}
            crosshairColour={HUD_CROSSHAIRS[choiceOf(player.settings, "a11y.crosshairColor")] ?? "#f2e9ea"}
            hidden={hudHiddenZones(preset)}
            layout={player.hudLayout}
            edit={editing}
            selected={selected}
            onSelect={setSelected}
            onPlace={player.placeHud}
            labels={labels}
          />
          {panel && !editing && !pause ? (
            <Panel
              variant="plate"
              lift
              padding="md"
              className="absolute top-24 right-24 scroll-quiet flex max-h-[calc(100%-48*var(--ui-unit))] w-[calc(340*var(--ui-unit))] flex-col gap-16 overflow-y-auto"
            >
              <span className="flex items-center justify-between">
                <Kicker tone="roy">Maquette</Kicker>
                <IconButton icon="close" label="Fermer la maquette" size="sm" onClick={() => setPanel(false)} />
              </span>
              <div className="flex flex-col gap-8">
                <span className={LABEL}>États</span>
                <div className="flex flex-wrap gap-8">
                  {Object.entries(SCENARIOS).map(([id, { label }]) => (
                    <Chip key={id} pressed={scenario === id} onClick={() => setScenario(id)}>
                      {label}
                    </Chip>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-8">
                <span className={LABEL}>Par-dessus</span>
                <Switch checked={hit} onCheckedChange={setHit} label={EXTRAS[0].label} />
                <Switch checked={pause} onCheckedChange={setPause} label="Pause · Échap" />
                <Switch checked={labels} onCheckedChange={setLabels} label="Nommer les zones" />
                <Switch checked={edit} onCheckedChange={setEdit} label="Déplacer les blocs" />
              </div>
              <div className="flex flex-col gap-8">
                <span className={LABEL}>Premier lancement</span>
                <Chip pressed={false} onClick={() => setFirstRun(true)} icon="star">
                  Proposer les dispositions
                </Chip>
              </div>
            </Panel>
          ) : null}
          {!panel && !editing && !pause ? (
            <span className="absolute top-24 right-24">
              <IconButton icon="gear" label="Ouvrir la maquette" onClick={() => setPanel(true)} />
            </span>
          ) : null}
        </div>
        {editing ? (
          <Panel variant="raised" texture="dither" padding="md" className="flex shrink-0 items-start gap-16">
            <HudLayoutTools selected={selected} onSelect={setSelected} />
            <IconButton icon="close" label="Finir le déplacement" size="sm" onClick={() => setEdit(false)} />
          </Panel>
        ) : null}
      </div>
      <PauseMenu open={pause} onClose={() => setPause(false)} />
      <HudPresetDialog open={firstRun} onClose={() => setFirstRun(false)} />
    </Screen>
  )
}
