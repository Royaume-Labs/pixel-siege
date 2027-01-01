import { useMemo, useState } from "react"
import { isDiscovered } from "@/data/bestiary/entries"
import { ZOMBIE_FAMILIES } from "@/data/bestiary/roster"
import type { BestiaryEntry, ZombieFamilyId } from "@/types/bestiary"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { ZombiePortrait } from "@/components/game/zombie-portrait"
import { Chip } from "@/components/ui/chip"
import { Divider } from "@/components/ui/divider"
import { EmptyState } from "@/components/ui/empty-state"
import { TextField } from "@/components/ui/text-field"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

export interface ZombieListProps {
  entries: readonly BestiaryEntry[]
  selected: string
  onSelect: (id: string) => void
  className?: string
}

const FAMILIES = Object.keys(ZOMBIE_FAMILIES) as ZombieFamilyId[]

const ROW = "px-block flex w-full items-center gap-12 px-12 py-8 text-left transition-colors"
const TILE = "px-block flex w-36 shrink-0 items-center justify-center [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch"

/** The zombies by family, those met first in each; a name looked for narrows them, a press keeps the met ones. */
export const ZombieList = ({ entries, selected, onSelect, className }: ZombieListProps) => {
  const [search, setSearch] = useState("")
  const [metOnly, setMetOnly] = useState(false)
  const wanted = search.trim().toLocaleLowerCase("fr")

  const shown = useMemo(() => {
    const kept = entries.filter((entry) => (!metOnly || entry.discovered) && entry.name.toLocaleLowerCase("fr").includes(wanted))
    return FAMILIES.map((family) => {
      const ofFamily = kept.filter((entry) => entry.family === family)
      const met = ofFamily.filter((entry) => entry.discovered).length
      return { family, ofFamily, met }
    }).filter(({ ofFamily }) => ofFamily.length > 0)
  }, [entries, metOnly, wanted])

  return (
    <div className={cn("flex min-h-0 flex-col gap-12", className)}>
      <TextField
        type="search"
        look="quiet"
        icon="search"
        aria-label="Rechercher un zombie"
        placeholder="Rechercher un zombie"
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        onClear={() => setSearch("")}
        className="shrink-0"
      />
      <Chip pressed={metOnly} onClick={() => setMetOnly(!metOnly)} icon="skull" className="shrink-0 self-start">
        Découverts seulement
      </Chip>
      {shown.length ? (
        <ul className="scroll-quiet flex min-h-0 flex-1 flex-col gap-20 overflow-y-auto pb-12">
          {shown.map(({ family, ofFamily, met }) => (
            <li key={family} className="flex flex-col gap-12">
              <Divider
                className="mr-8 ml-8"
                label={
                  <>
                    {ZOMBIE_FAMILIES[family].category} · {met} / {ofFamily.length}
                  </>
                }
              />
              <ul className="flex flex-col gap-6">
                {ofFamily.map((entry) =>
                  isDiscovered(entry) ? (
                    <li key={entry.id}>
                      <button
                        type="button"
                        onClick={() => onSelect(entry.id)}
                        aria-pressed={selected === entry.id}
                        className={cn(
                          ROW,
                          "px-focus [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch hover:[--px-fill:var(--color-bg-hover)] hover:[--px-line:var(--color-steel-bright)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]",
                        )}
                      >
                        <span className={TILE}>
                          <ZombiePortrait image={entry.image} name={entry.name} className="w-full" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-4">
                          <span className="truncate font-semibold text-text">{entry.name}</span>
                          <span className="truncate font-mono text-xs text-text-faint tabular-nums">{formatNumber(entry.kills)} éliminés</span>
                        </span>
                      </button>
                    </li>
                  ) : (
                    <li key={entry.id} aria-label={`${entry.name}, non découvert`}>
                      <div className={cn(ROW, "cursor-default")}>
                        <span className={cn(TILE, "text-text-faint")}>
                          <PixelIcon name="lock" />
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-4">
                          <span className="truncate font-semibold text-text-faint">{entry.name}</span>
                          <span className="truncate text-xs text-text-faint">Dossier non identifié</span>
                        </span>
                      </div>
                    </li>
                  ),
                )}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState icon="search" title="Aucun zombie" description="Aucun nom ne répond à cette recherche." className="flex-1 justify-center" />
      )}
    </div>
  )
}
