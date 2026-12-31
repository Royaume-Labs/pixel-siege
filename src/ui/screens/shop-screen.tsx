/*
 * BOUTIQUE: the ways in, a tile each with a picture of what it sells that
 * turns while looked at and comes back, then the shop of one.
 */

import { useCallback, useRef, useState } from "react"
import { OUTFIT_DISCOUNTS, outfitOf, SOLD_OUTFITS } from "@/game/data/wardrobe"
import type { ModelShowcase } from "@/game/render/model-showcase"
import { PageScreen } from "@/ui/components/page-screen"
import { HomeTile } from "@/ui/components/home-tile"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { useTurntable } from "@/ui/hooks/use-turntable"
import { CrateShopScreen, type CrateShopScreenProps } from "@/ui/screens/crate-shop-screen"
import { SkinShopScreen, type SkinShopScreenProps } from "@/ui/screens/skin-shop-screen"
import { WardrobeShopScreen, type WardrobeShopScreenProps } from "@/ui/screens/wardrobe-shop-screen"
import "@/ui/styles/crates.css"

export interface ShopScreenProps {
  /** The skins of the weapons, and the pieces of the soldier. */
  weapons: Omit<SkinShopScreenProps, "onBack">
  character: Omit<WardrobeShopScreenProps, "onBack" | "opened">
  /** The crates: their purchase by the server, and the scene of their opening. */
  crates: Omit<CrateShopScreenProps, "onBack" | "balance" | "createShowcase" | "onRefresh" | "selling"> & { onCollected: () => void }
  /** A weapon in its skin, or a chest, shown on a tile; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** The skin to open first, as `collection:number`: a gift to take. */
  at?: string
  onBack: () => void
}

type Section = "weapons" | "character" | "crates"
type Tile = Section

/** The share of its tile a chest covers: less than a weapon, that it breathes in the room the tile gives it. */
const CHEST_ON_TILE = 0.6

/** What the tiles show: a skin, a soldier and a chest of the game, and the largest share off a whole skin. */
const SHOWN = {
  weapon: "rifle",
  skin: "lion-royal",
  chest: "loot/chest-noble",
  crate: "noble" as const,
  outfit: outfitOf("guardians", 1) ?? SOLD_OUTFITS[0]!,
  most: Math.round(Math.max(...Object.values(OUTFIT_DISCOUNTS)) * 100),
}

interface SectionsProps extends Pick<ShopScreenProps, "character" | "createShowcase" | "onBack"> {
  /** What the class in use carries on a weapon, for the weapon shown to wear it as in a run. */
  carries?: SkinShopScreenProps["carries"]
  onOpen: (section: Section) => void
}

/** What a tile says where the game could not draw its picture: the way in stays. */
const Missing = ({ sentence }: { sentence: string }) => {
  return (
    <p className="preview-missing">
      {sentence}
    </p>
  )
}

const Sections = ({ character, createShowcase, carries, onOpen, onBack }: SectionsProps) => {
  const weapon = useRef<HTMLCanvasElement>(null)
  const soldier = useRef<HTMLCanvasElement>(null)
  const chest = useRef<HTMLCanvasElement>(null)
  /** The tile under the pointer, or the focus: its picture is the one turning. */
  const [over, setOver] = useState<Tile | null>(null)

  const { preview: shownWeapon, failed: noWeapon } = useLivePreview(createShowcase, weapon, (showcase) =>
    showcase.weapon(SHOWN.weapon, SHOWN.skin, carries?.(SHOWN.weapon)),
  )
  const { preview: shownSoldier, failed: noSoldier } = useLivePreview(character.createPreview, soldier, (preview) => preview.show(SHOWN.outfit.pieces))
  const { preview: shownChest, failed: noChest } = useLivePreview(createShowcase, chest, (showcase) => showcase.model(SHOWN.chest, CHEST_ON_TILE))

  useTurntable(over === "weapons", (angle) => shownWeapon?.turn(angle))
  useTurntable(over === "character", (angle) => shownSoldier?.turn(angle))
  useTurntable(over === "crates", (angle) => shownChest?.turn(angle))

  const watched = (tile: Tile) => ({
    onPointerEnter: () => setOver(tile),
    onPointerLeave: () => setOver(null),
    onFocus: () => setOver(tile),
    onBlur: () => setOver(null),
  })

  return (
    <PageScreen title="BOUTIQUE" subtitle="Choisissez ce que vous voulez acheter" full onBack={onBack}>
      <div className="shop__sections">
        <HomeTile
          title="Skins d’armes"
          description="Un skin pour une arme, ou pour toutes à la fois."
          button={{
            onClick: () => onOpen("weapons"),
            ...watched("weapons"),
          }}
          stage={
            <>
              <canvas ref={weapon} />
              {noWeapon && <Missing sentence="Aperçu de l’arme indisponible." />}
            </>
          }
        />
        <HomeTile
          title="Skins personnage"
          description={`Skins complets : jusqu’à ${SHOWN.most}\u00a0% de moins.`}
          tag={character.account?.gifts.length ? "Cadeau" : undefined}
          button={{
            onClick: () => onOpen("character"),
            ...watched("character"),
          }}
          stage={
            <>
              <canvas ref={soldier} />
              {noSoldier && <Missing sentence="Aperçu du soldat indisponible." />}
            </>
          }
        />
        <HomeTile
          title="Caisses"
          description="Trois coffres à ouvrir, des skins et des boosts."
          button={{
            onClick: () => onOpen("crates"),
            ...watched("crates"),
          }}
          stage={
            <>
              <canvas ref={chest} />
              {noChest && <Missing sentence="Aperçu de la caisse indisponible." />}
            </>
          }
        />
      </div>
    </PageScreen>
  )
}

export const ShopScreen = ({ weapons, character, crates, createShowcase, at, onBack }: ShopScreenProps) => {
  /** The shop opened, `null` while the ways in are shown. */
  const [section, setSection] = useState<Section | null>(at ? "character" : null)
  const { onRefresh: readSkins } = weapons
  const { onRefresh: readWardrobe } = character
  // One function from one render to the next: the crate shop asks for it on arrival, and would ask again on every render if it changed.
  const refresh = useCallback(() => {
    readSkins()
    readWardrobe()
  }, [readSkins, readWardrobe])

  if (section === "weapons") return <SkinShopScreen {...weapons} createShowcase={createShowcase} onBack={() => setSection(null)} />
  if (section === "character") return <WardrobeShopScreen {...character} opened={at} onBack={() => setSection(null)} />

  if (section === "crates") {
    // A crate lands in the locker and in the wardrobe; the balance is the player's, whichever account says it.
    return (
      <CrateShopScreen
        {...crates}
        selling={weapons.account?.currency === "roy"}
        balance={weapons.account?.balance ?? null}
        createShowcase={createShowcase}
        onRefresh={refresh}
        onCollected={crates.onCollected}
        // The way in showed the noble crate: the list opens on it.
        at={SHOWN.crate}
        onBack={() => setSection(null)}
      />
    )
  }

  return <Sections character={character} createShowcase={createShowcase} carries={weapons.carries} onOpen={setSection} onBack={onBack} />
}
