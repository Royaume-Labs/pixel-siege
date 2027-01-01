import { useMemo, useState } from "react"
import { usePlayer } from "@/app/providers/player-provider"
import { RARITIES, SLOTS, SLOT_ORDER, canWear, outfitDeal, outfitOf, piecePrice, wornPieces } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import type { Outfit, WardrobeCollection, WardrobePiece, WardrobeSlot } from "@/types/wardrobe"
import { Kicker } from "@/components/ui/kicker"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Panel } from "@/components/ui/panel"
import { useToast } from "@/components/ui/toast-provider"
import { short } from "@/engine/server/balance"
import { toneStyle } from "@/components/ui/tone"
import { CurrencyAmount } from "@/components/game/currency-amount"
import { OutfitCard } from "@/components/game/outfit-card"
import { PiecePicture } from "@/components/game/wardrobe-pictures"
import { RoyIcon } from "@/components/game/roy-icon"
import { Screen } from "@/components/layout/screen"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"
import { CharacterFallback } from "@/engine/fallbacks/character-fallback"
import { PreviewSlot } from "@/engine/preview-slot"
import { BuyBar } from "@/features/shop/buy/bar"
import { BuyButton } from "@/features/shop/buy/button"
import { CollectionList } from "@/features/shop/collection-list"
import { SectionBar } from "@/features/shop/section-bar"

type Mode = "outfits" | "pieces"

const ROW =
  "px-block flex w-full gap-12 px-12 py-6 px-notch [--px-fill:var(--color-bg-raised)] [--px-line:var(--color-line)] hover:[--px-fill:var(--color-bg-hover)] hover:[--px-line:var(--color-steel-bright)] aria-pressed:[--px-fill:var(--color-bg-overlay)] aria-pressed:[--px-line:var(--color-siege)]"

/** Skins personnage: the collections on the left, the skin on the soldier in the middle with its purchase under it, the skins of the collection on the right. */
export const CharacterSkins = () => {
  const player = usePlayer()
  const { toast } = useToast()
  const [collectionId, setCollectionId] = useState(WARDROBE[0]?.id ?? "")
  const [picked, setPicked] = useState<Outfit | null>(null)
  const [mode, setMode] = useState<Mode>("outfits")
  /** The piece of the collection under the eye, in the mode of the pieces apart: the soldier wears it, the stage closes on its slot. */
  const [piece, setPiece] = useState<WardrobePiece | null>(null)
  const [asking, setAsking] = useState(false)

  const collection = WARDROBE.find((entry) => entry.id === collectionId) as WardrobeCollection
  // Shown again from the top of the list when the collection changed under the skin picked.
  const outfit = (picked && collection.outfits.includes(picked) ? picked : collection.outfits[0]) as Outfit
  const deal = outfitDeal(outfit, player.owned.pieces)
  const held = deal.missing.length === 0
  const wornLook = outfitOf(player.look)
  const worn = wornLook?.number === outfit.number && wornLook.name === outfit.name
  const off = Math.round(RARITIES[collection.rarity].whole * 100)
  const subject = useMemo(() => wornPieces({ ...outfit.pieces, ...(piece ? { [piece.slot]: piece.id } : {}) }), [outfit, piece])

  const buy = () => {
    setAsking(false)
    // The server sells it: said when it was paid, and why not by the provider.
    void player.buyOutfit(outfit).then((paid) => {
      if (paid) toast({ kicker: "Boutique", title: "Skin acheté", detail: `${outfit.name} · ${collection.name}`, tone: collection.rarity, icon: "shirt" })
    })
  }
  const choose = (next: WardrobeCollection) => {
    setCollectionId(next.id)
    setPiece(null)
  }

  return (
    <Screen label="Skins personnage" padding="none" className="gap-16 px-32 pt-24 pb-16">
      <SectionBar title="Skins personnage" subtitle="Skins complets, ou leurs pièces une à une." />
      <div className="grid min-h-0 flex-1 grid-cols-[calc(320*var(--ui-unit))_minmax(0,1fr)_calc(440*var(--ui-unit))] grid-rows-[minmax(0,1fr)] gap-24">
        <Panel variant="raised" texture="dither" padding="md" className="flex min-h-0 flex-col gap-16">
          <Kicker tone="siege">{WARDROBE.length} collections</Kicker>
          <CollectionList owned={player.owned.pieces} selected={collection.id} onSelect={choose} className="min-h-0 flex-1" />
        </Panel>
        <section aria-label="Skin choisi" className="flex min-h-0 flex-col gap-16">
          <div className="relative min-h-0 flex-1">
            <PreviewSlot
              kind="character"
              subject={subject}
              focus={mode === "pieces" && piece ? piece.slot : null}
              lower={0.1}
              label={`Le soldat dans ${outfit.name}, à faire tourner en glisser`}
              fallback={<CharacterFallback vox={28} feet="80%" />}
              className="size-full"
            />
            <div className="pointer-events-none absolute inset-x-24 top-16 flex flex-col gap-8" style={toneStyle(collection.rarity)}>
              <span className="font-pixel text-2xs leading-none tracking-[var(--track-wide)] text-(--tone) uppercase">{collection.name}</span>
              <span className="font-display text-3xl leading-none tracking-[var(--track-tight)] text-text uppercase [text-shadow:var(--px-lift)]">
                {mode === "pieces" && piece ? piece.name : outfit.name}
              </span>
              <span className="text-md text-text-dim [text-shadow:var(--px-lift)]">
                {mode === "pieces" && piece ? SLOTS[piece.slot].label : worn ? "Porté" : held ? "Possédé" : "En vente"}
              </span>
            </div>
          </div>
          {mode === "pieces" && piece ? (
            <BuyBar label={`Pièce · ${SLOTS[piece.slot].label}`} price={canWear(piece.id, player.owned.pieces) ? null : piecePrice(piece.id)}>
              {canWear(piece.id, player.owned.pieces) ? null : (
                <BuyButton
                  label="Acheter"
                  size="md"
                  price={piecePrice(piece.id) ?? 0}
                  roy={player.profile.roy}
                  onClick={() =>
                    void player
                      .buyPiece(piece.id)
                      .then((paid) => paid && toast({ kicker: "Boutique", title: "Pièce achetée", detail: piece.name, tone: collection.rarity, icon: "patch" }))
                  }
                  className="shrink-0"
                />
              )}
            </BuyBar>
          ) : (
            <BuyBar label={held ? "Skin complet" : `Skin complet · −${off} %`} price={held ? null : deal.price} full={deal.full}>
              <BuyButton
                label="Acheter"
                size="md"
                price={deal.price}
                roy={player.profile.roy}
                onClick={() => setAsking(true)}
                held={held ? { action: "Porter", worn: "Porté", wornAlready: worn, onUse: () => player.wearOutfit(outfit) } : undefined}
                className="shrink-0"
              />
            </BuyBar>
          )}
        </section>
        <Panel variant="raised" texture="dither" padding="none" className="flex min-h-0 flex-col overflow-hidden">
          <div className="flex shrink-0 flex-col gap-8 px-20 pt-16 pb-12">
            <Kicker>
              {collection.outfits.length} skins · {off} % de moins en skin complet
            </Kicker>
            <h2 className="truncate font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{collection.name}</h2>
            <div className="flex gap-8 pt-4">
              <Chip
                pressed={mode === "outfits"}
                onClick={() => {
                  setMode("outfits")
                  setPiece(null)
                }}
                icon="shirt"
                className="shrink-0"
              >
                Skins complets
              </Chip>
              <Chip pressed={mode === "pieces"} onClick={() => setMode("pieces")} icon="patch" className="shrink-0">
                Pièces séparées
              </Chip>
            </div>
          </div>
          {mode === "outfits" ? (
            <div className="scroll-quiet grid min-h-0 flex-1 grid-cols-2 content-start gap-12 overflow-y-auto px-12 pb-12">
              {collection.outfits.map((entry) => {
                const entryDeal = outfitDeal(entry, player.owned.pieces)
                const entryHeld = entryDeal.missing.length === 0
                const entryWorn = wornLook?.number === entry.number && wornLook.name === entry.name
                return (
                  <OutfitCard
                    key={`${collection.id}-${entry.number}`}
                    outfit={entry}
                    worn={entryWorn}
                    onSelect={() => setPicked(entry)}
                    badge={
                      entryWorn ? (
                        <Badge tone="siege" className="absolute top-8 left-8">
                          Porté
                        </Badge>
                      ) : entryHeld ? (
                        <Badge className="absolute top-8 left-8">Possédé</Badge>
                      ) : null
                    }
                    footer={
                      entryHeld ? null : (
                        <span className="flex items-center gap-8">
                          {entryDeal.full > entryDeal.price ? (
                            <s className="font-mono text-xs text-text-faint tabular-nums">{formatNumber(entryDeal.full)}</s>
                          ) : null}
                          <CurrencyAmount amount={entryDeal.price} size="sm" />
                        </span>
                      )
                    }
                  />
                )
              })}
            </div>
          ) : (
            <ul className="scroll-quiet flex min-h-0 flex-1 flex-col gap-16 overflow-y-auto px-12 pb-12">
              {SLOT_ORDER.map((slot: WardrobeSlot) => (
                <li key={slot} className="flex flex-col gap-12">
                  <Kicker className="px-8">{SLOTS[slot].label}</Kicker>
                  <ul className="flex flex-col gap-6">
                    {collection.pieces
                      .filter((entry) => entry.slot === slot)
                      .map((entry) => {
                        const price = piecePrice(entry.id)
                        const owns = canWear(entry.id, player.owned.pieces)
                        return (
                          <li key={entry.id} className={cn(ROW, "items-center")}>
                            <button
                              type="button"
                              onClick={() => setPiece(piece?.id === entry.id ? null : entry)}
                              aria-pressed={piece?.id === entry.id}
                              className="flex min-w-0 flex-1 cursor-pointer items-center gap-12 text-left px-focus outline-none"
                            >
                              <span className="px-block flex h-96 w-72 shrink-0 items-center justify-center bg-bg [--px-border:1px] [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
                                <PiecePicture piece={entry.id} kind="closeup" className="size-full p-4" />
                              </span>
                              <span className="flex min-w-0 flex-1 flex-col gap-4">
                                <span className="truncate font-semibold text-text">{entry.name}</span>
                                <span className="truncate text-xs text-text-faint">{collection.name}</span>
                              </span>
                            </button>
                            {owns ? (
                              <Badge>Possédée</Badge>
                            ) : price === null ? null : (
                              <Button
                                size="sm"
                                variant="secondary"
                                disabled={short(player.profile.roy, price)}
                                onClick={() =>
                                  void player
                                    .buyPiece(entry.id)
                                    .then(
                                      (paid) =>
                                        paid &&
                                        toast({ kicker: "Boutique", title: "Pièce achetée", detail: entry.name, tone: collection.rarity, icon: "patch" }),
                                    )
                                }
                              >
                                <span className="inline-flex items-center gap-6">
                                  <RoyIcon className="size-[calc(16*var(--ui-unit))]" />
                                  {formatNumber(price)}
                                </span>
                              </Button>
                            )}
                          </li>
                        )
                      })}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <ConfirmDialog
        open={asking}
        title="Acheter ce skin ?"
        message={`${outfit.name} (${collection.name}) : ${formatNumber(deal.price)} ROY`}
        confirmLabel="Acheter"
        onConfirm={buy}
        onClose={() => setAsking(false)}
      />
    </Screen>
  )
}
