import { useMemo, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { bestiaryEntries, isDiscovered, modelOf } from "@/data/bestiary/entries"
import { Screen } from "@/components/layout/screen"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { EmptyState } from "@/components/ui/empty-state"
import { toneStyle } from "@/components/ui/tone"
import { ZombiePortrait } from "@/components/game/zombie-portrait"
import { PreviewSlot } from "@/engine/preview-slot"
import type { ModelSubject } from "@/engine/port"
import { ZombieList } from "@/features/bestiary/zombie/list"
import { ZombieSheet } from "@/features/bestiary/zombie/sheet"

/** The bestiary: the zombies met on the left by family, the one under the eye in the middle, its dossier on the right. */
export const BestiaryScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const entries = useMemo(() => bestiaryEntries(player.bestiary), [player.bestiary])
  const met = useMemo(() => entries.filter(isDiscovered), [entries])
  const [selected, setSelected] = useState(() => met[0]?.id ?? "")
  const zombie = met.find((entry) => entry.id === selected) ?? met[0]
  const model = useMemo<ModelSubject | null>(() => (zombie ? { path: modelOf(zombie.id) } : null), [zombie])

  return (
    <Screen label="Bestiaire" padding="none" className="px-32 pt-24 pb-16">
      <div className="grid min-h-0 flex-1 grid-cols-[calc(320*var(--ui-unit))_minmax(0,1fr)_calc(400*var(--ui-unit))] grid-rows-[minmax(0,1fr)] gap-24">
        <Panel variant="raised" texture="dither" padding="md" className="flex min-h-0 flex-col gap-16">
          <Kicker tone="siege">
            {met.length} / {entries.length} zombies découverts
          </Kicker>
          <ZombieList entries={entries} selected={zombie?.id ?? ""} onSelect={setSelected} className="min-h-0 flex-1" />
        </Panel>
        <section aria-label="Zombie à l'étude" className="relative min-h-0">
          {zombie && model ? (
            <>
              <div className="absolute inset-0">
                <PreviewSlot
                  kind="model"
                  subject={model}
                  turntable="always"
                  label={`${zombie.name}, le modèle du jeu, à faire tourner en glissant`}
                  fallback={
                    <div className="absolute top-[8%] bottom-[10%] left-1/2 aspect-3/4 -translate-x-1/2">
                      <ZombiePortrait image={zombie.image} name={zombie.name} turning className="size-full" />
                    </div>
                  }
                  className="size-full"
                />
              </div>
              <div className="pointer-events-none absolute inset-x-24 top-16 flex flex-col gap-8" style={toneStyle(zombie.tone)}>
                <span className="flex items-center gap-6 font-pixel text-2xs leading-none tracking-[var(--track-wide)] text-(--tone) uppercase">
                  <span aria-hidden className="size-[calc(6*var(--ui-unit))] bg-current" />
                  {zombie.category} · {zombie.rarity}
                </span>
                <span className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase [text-shadow:var(--px-lift)]">
                  {zombie.name}
                </span>
              </div>
            </>
          ) : (
            <EmptyState
              icon="skull"
              title="Aucun dossier"
              description="Le bestiaire se remplit à mesure que vous rencontrez des zombies dans le royaume."
              className="absolute inset-0 justify-center"
            />
          )}
        </section>
        <Panel variant="raised" texture="dither" padding="none" className="min-h-0 overflow-hidden">
          {zombie ? <ZombieSheet zombie={zombie} /> : null}
        </Panel>
      </div>
    </Screen>
  )
}
