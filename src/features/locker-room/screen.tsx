import { useMemo, useState } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { usePlayer } from "@/app/providers/player-provider"
import { useToast } from "@/components/ui/toast-provider"
import { Screen } from "@/components/layout/screen"
import { Kicker } from "@/components/ui/kicker"
import { Button } from "@/components/ui/button"
import { Panel } from "@/components/ui/panel"
import { PreviewSlot } from "@/engine/preview-slot"
import { CharacterFallback } from "@/engine/fallbacks/character-fallback"
import { SLOT_ORDER, outfitHeld, outfitOf, wornPieces } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { Outfit, SoldierLook, WardrobeSlot } from "@/types/wardrobe"
import { SlotRail } from "@/features/locker-room/slot-rail"
import { PieceList } from "@/features/locker-room/piece-list"
import { CollectionList } from "@/features/locker-room/collection-list"

type View = WardrobeSlot | "collections"

/** The vestiaire: the soldier in the middle, its eight slots on the left, what the player holds on the right. */
export const LockerRoomScreen = (_props: ScreenComponentProps) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [view, setView] = useState<View>("collections")
  const [trial, setTrial] = useState<SoldierLook | null>(null)
  const outfit = outfitOf(player.look)
  const bare = SLOT_ORDER.every((slot) => !player.look[slot])
  const held = useMemo(
    () => WARDROBE.reduce((sum, collection) => sum + collection.outfits.filter((whole) => outfitHeld(whole, player.owned.pieces)).length, 0),
    [player.owned.pieces],
  )

  const wear = (piece: string) => {
    if (view === "collections") return
    player.wear(view, piece)
    setTrial(null)
  }

  const wearOutfit = (whole: Outfit) => {
    player.wearOutfit(whole)
    setTrial(null)
    toast({ kicker: "Vestiaire", title: "Skin porté", detail: whole.name, tone: "siege", icon: "shirt" })
  }

  return (
    <Screen label="Vestiaire" padding="none" className="px-32 pt-24 pb-16">
      <div className="grid min-h-0 flex-1 grid-cols-[calc(260*var(--ui-unit))_minmax(0,1fr)_calc(380*var(--ui-unit))] grid-rows-[minmax(0,1fr)] gap-24">
        <Panel variant="raised" texture="dither" padding="md" className="flex min-h-0 flex-col gap-16">
          <Kicker tone="siege">Vestiaire</Kicker>
          <SlotRail look={player.look} view={view} outfits={held} onSelect={setView} className="scroll-quiet min-h-0 overflow-y-auto" />
        </Panel>
        <section aria-label="Votre soldat" className="relative min-h-0">
          <div className="absolute inset-0">
            <PreviewSlot
              kind="character"
              subject={wornPieces(trial ?? player.look)}
              focus={view === "collections" ? null : view}
              label="Votre soldat, équipé selon votre choix, à faire tourner en glissant"
              fallback={<CharacterFallback vox={28} feet="80%" />}
              className="size-full"
            />
          </div>
          <div className="pointer-events-none absolute inset-x-24 top-16 flex items-start justify-between gap-16">
            <div className="flex flex-col gap-6">
              <span className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">
                {outfit ? outfit.name : bare ? "Sans rien" : "Tenue personnalisée"}
              </span>
              <span className="font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">{trial ? "Essai en cours" : "Porté"}</span>
            </div>
            {!bare ? (
              <span className="pointer-events-auto">
                <Button variant="ghost" size="sm" icon="close" onClick={() => player.bareAll()}>
                  Tout retirer
                </Button>
              </span>
            ) : null}
          </div>
        </section>
        <Panel variant="raised" texture="dither" padding="none" className="min-h-0 overflow-hidden">
          {view === "collections" ? (
            <CollectionList look={player.look} owned={player.owned.pieces} onWear={wearOutfit} />
          ) : (
            <PieceList slot={view} look={player.look} owned={player.owned.pieces} onWear={wear} onTry={setTrial} />
          )}
        </Panel>
      </div>
    </Screen>
  )
}
