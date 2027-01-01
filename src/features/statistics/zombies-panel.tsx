import { useMemo } from "react"
import type { DiscoveredZombie } from "@/types/bestiary"
import { usePlayer } from "@/app/providers/player-provider"
import { bestiaryEntries, isDiscovered } from "@/data/bestiary/entries"
import { ZOMBIE_FAMILIES } from "@/data/bestiary/roster"
import { formatNumber } from "@/lib/format"
import { Divider } from "@/components/ui/divider"
import { EmptyState } from "@/components/ui/empty-state"
import { ProgressBar } from "@/components/ui/progress-bar"
import { ZombiePortrait } from "@/components/game/zombie-portrait"

const FAMILIES = Object.keys(ZOMBIE_FAMILIES) as (keyof typeof ZOMBIE_FAMILIES)[]

/** The zombies the player met, family by family, those put down the most first: a bar each against the worst of its family. */
export const ZombiesPanel = () => {
  const player = usePlayer()
  const met = useMemo(() => bestiaryEntries(player.bestiary).filter(isDiscovered), [player.bestiary])
  const total = met.reduce((sum, entry) => sum + entry.kills, 0)
  const byFamily = FAMILIES.map((family) => {
    const ofFamily = met.filter((entry): entry is DiscoveredZombie => entry.family === family).sort((one, other) => other.kills - one.kills)
    return {
      family,
      ofFamily,
      kills: ofFamily.reduce((sum, entry) => sum + entry.kills, 0),
    }
  }).filter(({ ofFamily }) => ofFamily.length > 0)

  if (!met.length) {
    return <EmptyState icon="skull" title="Aucun zombie rencontré" description="Le royaume se remplit à mesure que vous y entrez." className="m-auto" />
  }
  return (
    <div className="flex flex-col gap-16">
      <p className="text-md text-text-dim">
        <span className="font-mono text-text tabular-nums">{formatNumber(total)}</span> zombies mis bas, sur{" "}
        <span className="font-mono text-text tabular-nums">{met.length}</span> rencontrés.
      </p>
      {byFamily.map(({ family, ofFamily, kills }) => {
        const most = ofFamily[0]?.kills ?? 1
        return (
          <section key={family} className="flex flex-col gap-12">
            <Divider label={`${ZOMBIE_FAMILIES[family].category} · ${formatNumber(kills)}`} className="mr-8 ml-8" />
            <ul className="flex flex-col gap-12">
              {ofFamily.map((entry) => (
                <li key={entry.id} className="flex items-center gap-16">
                  <ZombiePortrait image={entry.image} name={entry.name} className="size-48 shrink-0" />
                  <ProgressBar value={entry.kills} max={most} tone="siege" size="sm" label={entry.name} className="flex-1">
                    <span className="font-mono text-base text-text tabular-nums">{formatNumber(entry.kills)}</span>
                  </ProgressBar>
                </li>
              ))}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
