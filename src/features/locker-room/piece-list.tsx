import { SLOTS, canWear, piecesOfSlot } from "@/data/wardrobe"
import type { SoldierLook, WardrobeSlot } from "@/types/wardrobe"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Badge } from "@/components/ui/badge"
import { Kicker } from "@/components/ui/kicker"
import { PiecePicture } from "@/components/game/wardrobe-pictures"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { cn } from "@/lib/cn"

export interface PieceListProps {
  slot: WardrobeSlot
  look: SoldierLook
  /** The pieces the player holds: the others are for sale in the boutique, not here. */
  owned: readonly string[]
  onWear: (piece: string) => void
  onTry: (look: SoldierLook | null) => void
  className?: string
}

const ROW =
  "px-block px-notch flex w-full items-center gap-14 px-12 py-10 text-left transition-colors [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel-bright)] hover:[--px-fill:var(--color-bg-hover)]"

/** The pieces the player holds for a slot, with nothing at the top: hover tries one on, a click wears it. The worn one keeps its mark. */
export const PieceList = ({ slot, look, owned, onWear, onTry, className }: PieceListProps) => {
  const worn = look[slot] ?? ""
  const pieces = piecesOfSlot(slot).filter((piece) => canWear(piece.id, owned))
  const tryWith = (piece: string) => onTry({ ...look, [slot]: piece })

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex shrink-0 flex-col gap-8 px-20 pt-16 pb-12">
        <Kicker>{pieces.length} pièces possédées</Kicker>
        <h2 className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{SLOTS[slot].label}</h2>
        <p className="text-sm text-text-dim">{SLOTS[slot].description}</p>
      </div>
      <ul className="scroll-quiet flex min-h-0 flex-col gap-8 overflow-y-auto px-12 pb-12">
        <li>
          <button
            type="button"
            onClick={() => onWear("")}
            onMouseEnter={() => onTry({ ...look, [slot]: "" })}
            onMouseLeave={() => onTry(null)}
            aria-pressed={worn === ""}
            className={cn(ROW, worn === "" && "[--px-fill:var(--color-bg-overlay)] [--px-line:var(--color-siege)]")}
          >
            <span className="flex size-56 shrink-0 items-center justify-center bg-bg text-text-faint" style={{ clipPath: "var(--px-clip-notch)" }}>
              <PixelIcon name="close" />
            </span>
            <span className="flex min-w-0 flex-1 flex-col gap-4">
              <span className="font-semibold text-text">Aucun</span>
              <span className="text-xs text-text-faint">Retire la pièce de cet emplacement.</span>
            </span>
            {worn === "" ? <Badge tone="siege">Porté</Badge> : null}
          </button>
        </li>
        {pieces.map((piece) => {
          const selected = worn === piece.id
          return (
            <li key={piece.id}>
              <button
                type="button"
                onClick={() => onWear(piece.id)}
                onMouseEnter={() => tryWith(piece.id)}
                onMouseLeave={() => onTry(null)}
                onFocus={() => tryWith(piece.id)}
                onBlur={() => onTry(null)}
                aria-pressed={selected}
                className={cn(ROW, selected && "[--px-fill:var(--color-bg-overlay)] [--px-line:var(--color-siege)]")}
              >
                <span className="size-64 shrink-0 bg-bg" style={{ clipPath: "var(--px-clip-notch)" }}>
                  <PiecePicture piece={piece.id} kind="closeup" />
                </span>
                <span className="flex min-w-0 flex-1 flex-col gap-4">
                  <span className="truncate font-semibold text-text">{piece.name}</span>
                  <span className="truncate text-xs text-text-dim">{piece.collection.name.replace(/\s*\(.*\)$/, "")}</span>
                  <RarityIndicator rarity={piece.collection.rarity} />
                </span>
                {selected ? <Badge tone="siege">Porté</Badge> : null}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
