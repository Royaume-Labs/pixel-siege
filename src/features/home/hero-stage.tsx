import type { ReactNode } from "react"
import { PreviewSlot } from "@/engine/preview-slot"
import { CharacterFallback } from "@/engine/fallbacks/character-fallback"
import { wornPieces } from "@/data/wardrobe"
import type { SoldierLook } from "@/types/wardrobe"
import { cn } from "@/lib/cn"

export interface HeroStageProps {
  look: SoldierLook
  children?: ReactNode
  className?: string
}

/** The stage of the home: the place the game draws the soldier in its outfit, and whatever the layout says of it. */
export const HeroStage = ({ look, children, className }: HeroStageProps) => (
  <section aria-label="Votre opérateur" className={cn("relative min-h-0", className)}>
    <div className="absolute inset-0">
      <PreviewSlot
        kind="character"
        subject={wornPieces(look)}
        label="Votre opérateur, à faire tourner en glissant"
        fallback={<CharacterFallback vox={28} feet="66%" />}
        className="size-full"
      />
    </div>
    {children}
  </section>
)
