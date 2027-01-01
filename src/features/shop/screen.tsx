import { useMemo } from "react"
import type { ScreenComponentProps } from "@/app/router/screen-registry"
import { navigate } from "@/app/router/navigation"
import { wornPieces } from "@/data/wardrobe"
import { WARDROBE } from "@/data/wardrobe-catalogue"
import { ARMS } from "@/data/shop/arms"
import { MADE_SKINS, UNIVERSAL_SKINS } from "@/data/shop/skins"
import { CRATES } from "@/data/shop/crates"
import { skinOf } from "@/data/shop/skin-offers"
import { Kicker } from "@/components/ui/kicker"
import { Panel } from "@/components/ui/panel"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { Screen } from "@/components/layout/screen"
import { CharacterFallback } from "@/engine/fallbacks/character-fallback"
import { PreviewSlot } from "@/engine/preview-slot"
import type { ModelSubject, WeaponSubject } from "@/engine/port"
import { ShopTile } from "@/features/shop/tile"
import { WeaponSkins } from "@/features/shop/weapon/skins"
import { CharacterSkins } from "@/features/shop/character-skins"
import { Crates } from "@/features/shop/crates"

export type ShopSection = "armes" | "personnages" | "caisses"

const SECTIONS: readonly ShopSection[] = ["armes", "personnages", "caisses"]

/** What the ways in show: a weapon in a legendary skin, a soldier of the Guardians, the dearest chest. */
const SHOWN_SKIN: WeaponSubject = { model: "m4a1", skin: skinOf("m4a1", "lion-royal"), margin: 0.9 }
const SHOWN_OUTFIT = wornPieces(WARDROBE.find((collection) => collection.id === "guardians")?.outfits[0]?.pieces ?? {})
const SHOWN_CHEST: ModelSubject = { path: "/assets/models/loot/chest-royal.glb", margin: 1.9 }

/** The largest share off a whole skin, as the catalogue sells it. */
const MOST_OFF = 30

const SKINS = UNIVERSAL_SKINS.length + Object.values(MADE_SKINS).reduce((sum, skins) => sum + skins.length, 0)
const OUTFITS = WARDROBE.reduce((sum, collection) => sum + collection.outfits.length, 0)

/** The boutique: three ways in, each a shop of its own reached by the address of the page. */
export const ShopScreen = ({ params }: ScreenComponentProps) => {
  const section = SECTIONS.find((entry) => entry === params[0])
  if (section === "armes") return <WeaponSkins />
  if (section === "personnages") return <CharacterSkins />
  if (section === "caisses") return <Crates />
  return <ShopHome />
}

const ShopHome = () => {
  const weapon = useMemo<WeaponSubject>(() => SHOWN_SKIN, [])
  const outfit = useMemo(() => SHOWN_OUTFIT, [])
  const chest = useMemo<ModelSubject>(() => SHOWN_CHEST, [])

  return (
    <Screen label="Boutique" className="gap-24">
      <div className="flex shrink-0 flex-col gap-6">
        <Kicker tone="siege">Boutique</Kicker>
        <h1 className="font-display text-4xl leading-none tracking-[var(--track-tight)] text-text uppercase">Choisissez ce que vous voulez acheter</h1>
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-3 gap-24">
        <ShopTile
          kicker={`${ARMS.length} armes · ${SKINS} skins`}
          title="Skins d'armes"
          subtitle="Pour une arme, ou pour toutes à la fois."
          onOpen={() => navigate("shop", ["armes"])}
        >
          <span className="absolute inset-0">
            <PreviewSlot
              kind="weapon"
              subject={weapon}
              turntable="hover"
              label="Un fusil d'assaut dans son skin Lion Royal"
              fallback={<span className="absolute inset-0 flex items-center justify-center text-text-faint">Aperçu indisponible</span>}
              drag={false}
              className="size-full"
            />
          </span>
        </ShopTile>
        <ShopTile
          kicker={`${WARDROBE.length} collections · ${OUTFITS} skins`}
          title="Skins personnage"
          subtitle={`Skins complets, jusqu'à ${MOST_OFF} % de moins.`}
          onOpen={() => navigate("shop", ["personnages"])}
        >
          <span className="absolute inset-0">
            <PreviewSlot
              kind="character"
              subject={outfit}
              focus="tile"
              turntable="hover"
              label="Un soldat dans le skin Gardien ailé"
              fallback={<CharacterFallback vox={28} feet="80%" />}
              drag={false}
              className="size-full"
            />
          </span>
        </ShopTile>
        <ShopTile
          kicker={`${Object.keys(CRATES).length} coffres`}
          title="Caisses"
          subtitle="Des skins et des pièces à débloquer."
          onOpen={() => navigate("shop", ["caisses"])}
        >
          <span className="absolute inset-0">
            <PreviewSlot
              kind="model"
              subject={chest}
              turntable="hover"
              label="Un coffre royal"
              fallback={
                <span className="absolute inset-0 flex items-center justify-center text-roy">
                  <PixelIcon name="crate" className="size-[calc(96*var(--ui-unit))]" />
                </span>
              }
              drag={false}
              className="size-full"
            />
          </span>
        </ShopTile>
      </div>
      <Panel variant="ghost" padding="sm" className="shrink-0">
        <p className="text-sm text-text-dim">Tout s'achète en ROY, gagnés vague après vague. Les objets en double dans une caisse deviennent un boost d'XP.</p>
      </Panel>
    </Screen>
  )
}
