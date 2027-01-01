import { useMemo, useState } from "react"
import { ARMS } from "@/data/shop/arms"
import { ARM_TYPES } from "@/data/shop/arm-types"
import { ALL_WEAPONS } from "@/data/shop/skin-offers"
import { WeaponIcon } from "@/components/game/weapon-icon"
import { Divider } from "@/components/ui/divider"
import { EmptyState } from "@/components/ui/empty-state"
import { TextField } from "@/components/ui/text-field"
import { cn } from "@/lib/cn"

export interface WeaponListProps {
  /** The arm whose skins are listed, or `*` for the skins made for every weapon. */
  selected: string
  onSelect: (weapon: string) => void
  className?: string
}

const TYPES = Object.keys(ARM_TYPES)

/** The weapon the universal skins are shown on, as the stage shows them. */
const EXAMPLE = ARMS[0]!.model

const ROW = "px-block flex h-52 w-full items-center gap-12 px-12 text-left transition-colors px-notch"
const STATE =
  "[--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] hover:[--px-fill:var(--color-bg-hover)] hover:[--px-line:var(--color-steel-bright)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]"

/** The arms of the kingdom by type, the skins made for every weapon on top; a name looked for narrows them. */
export const WeaponList = ({ selected, onSelect, className }: WeaponListProps) => {
  const [search, setSearch] = useState("")
  const wanted = search.trim().toLocaleLowerCase("fr")

  const shown = useMemo(() => {
    const kept = ARMS.filter((arm) => arm.name.toLocaleLowerCase("fr").includes(wanted))
    return TYPES.map((type) => ({ type, arms: kept.filter((arm) => arm.type === type) })).filter(({ arms }) => arms.length > 0)
  }, [wanted])

  return (
    <div className={cn("flex min-h-0 flex-col gap-12", className)}>
      <TextField
        type="search"
        look="quiet"
        icon="search"
        aria-label="Rechercher une arme"
        placeholder="Rechercher une arme"
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
        onClear={() => setSearch("")}
        className="shrink-0"
      />
      <ul className="scroll-quiet flex min-h-0 flex-1 flex-col gap-16 overflow-y-auto pb-12">
        <li>
          <button type="button" onClick={() => onSelect(ALL_WEAPONS)} aria-pressed={selected === ALL_WEAPONS} className={cn(ROW, STATE)}>
            <span className="flex h-24 w-64 shrink-0 items-center justify-center">
              <WeaponIcon model={EXAMPLE} />
            </span>
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-12">
              <span className="truncate font-semibold text-text">Toutes les armes</span>
              <span className="shrink-0 text-2xs text-text-faint">universels</span>
            </span>
          </button>
        </li>
        {shown.length ? (
          shown.map(({ type, arms }) => (
            <li key={type} className="flex flex-col gap-12">
              <Divider label={ARM_TYPES[type]} className="mr-8 ml-8" />
              <ul className="flex flex-col gap-6">
                {arms.map((arm) => (
                  <li key={arm.id}>
                    <button type="button" onClick={() => onSelect(arm.id)} aria-pressed={selected === arm.id} className={cn(ROW, STATE)}>
                      <span className="flex h-24 w-64 shrink-0 items-center justify-center">
                        <WeaponIcon model={arm.model} />
                      </span>
                      <span className="truncate font-semibold text-text">{arm.name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </li>
          ))
        ) : (
          <li>
            <EmptyState icon="search" title="Aucune arme" description="Aucun nom ne répond à cette recherche." />
          </li>
        )}
      </ul>
    </div>
  )
}
