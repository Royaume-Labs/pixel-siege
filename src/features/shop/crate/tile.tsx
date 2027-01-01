import { useMemo } from "react"
import { crateValue } from "@/data/shop/crate/odds"
import { SKIN_RARITIES } from "@/data/shop/skins"
import type { CrateDefinition, SkinRarity } from "@/types/shop"
import { Kicker } from "@/components/ui/kicker"
import { TONE_CLASS } from "@/components/ui/tone"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { PreviewSlot } from "@/engine/preview-slot"
import type { ModelSubject } from "@/engine/port"
import { formatNumber, formatPercent } from "@/lib/format"
import { cn } from "@/lib/cn"
import { BuyButton } from "@/features/shop/buy/button"

export interface CrateTileProps {
  crate: CrateDefinition
  /** No crate is sold while one opens. */
  buying: boolean
  /** The ROY the player has; `null` while they cannot be read. */
  roy: number | null
  onAsk: () => void
}

const RARITIES = Object.keys(SKIN_RARITIES) as SkinRarity[]

/** « COFFRE ROYAUME » as it is read: « Coffre Royaume ». */
export const titled = (name: string) => name.toLowerCase().replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())

/** A crate for sale: the chest of the owner turning above its name, what it gives by rarity, and the button that opens it. */
export const CrateTile = ({ crate, buying, roy, onAsk }: CrateTileProps) => {
  const subject = useMemo<ModelSubject>(() => ({ path: `/assets/models/loot/chest-${crate.model}.glb`, margin: 1.7 }), [crate.model])
  const worth = crateValue(crate.id)

  return (
    <div className="px-block flex min-h-0 flex-col [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] px-notch">
      <div className="relative min-h-0 flex-1">
        <PreviewSlot
          kind="model"
          subject={subject}
          turntable="hover"
          drag={false}
          label={`Le ${titled(crate.name)}`}
          fallback={
            <span className="absolute inset-0 flex items-center justify-center text-roy">
              <PixelIcon name="crate" className="size-[calc(96*var(--ui-unit))]" />
            </span>
          }
          className="size-full"
        />
      </div>
      <div className="flex shrink-0 flex-col gap-10 px-24 pt-4 pb-20">
        <div className="flex flex-col gap-6">
          <Kicker tone="roy">Caisse</Kicker>
          <h2 className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase">{titled(crate.name)}</h2>
        </div>
        <ul className="flex flex-col gap-4">
          {RARITIES.map((rarity) => (
            <li key={rarity} className="flex items-center justify-between gap-12 font-mono text-xs">
              <span className={cn("flex items-center gap-8", crate.odds[rarity] > 0 ? "text-text-dim" : "text-text-faint")}>
                <span aria-hidden className={TONE_CLASS[rarity] + " size-8"} />
                {SKIN_RARITIES[rarity].label}
              </span>
              <span className="text-text tabular-nums">{crate.odds[rarity] > 0 ? formatPercent(crate.odds[rarity], 0) : "—"}</span>
            </li>
          ))}
          <li className="flex items-center justify-between gap-12 font-mono text-xs text-text-faint">
            <span>Second objet · troisième</span>
            <span className="tabular-nums">
              {formatPercent(crate.bonus.second, 0)} · {formatPercent(crate.bonus.third, 0)}
            </span>
          </li>
        </ul>
        <p className="text-sm leading-relaxed text-text-dim">
          Un objet sûr. Valeur moyenne d'une ouverture : <span className="font-mono text-text tabular-nums">{formatNumber(worth.average)}</span> ROY, au plus{" "}
          <span className="font-mono text-text tabular-nums">{formatNumber(worth.best)}</span>.
        </p>
        <div className="mt-auto">
          <BuyButton label="Ouvrir" price={crate.price} roy={roy} disabled={buying} onClick={onAsk} className="w-full" />
        </div>
      </div>
    </div>
  )
}
