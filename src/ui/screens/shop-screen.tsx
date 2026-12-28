/*
 * BOUTIQUE: the ways in, a tile each with a picture of what it sells that
 * turns while looked at and comes back, then the shop of one. The crates are
 * still to come: their tile says so and opens nothing.
 */
import { useRef, useState } from 'react'
import { OUTFIT_DISCOUNTS, outfitOf, SOLD_OUTFITS } from '@/game/data/wardrobe'
import type { ModelShowcase } from '@/game/render/model-showcase'
import { PageScreen } from '@/ui/components/page-screen'
import { PreviewTile } from '@/ui/components/preview-tile'
import { useLivePreview } from '@/ui/hooks/use-live-preview'
import { useTurntable } from '@/ui/hooks/use-turntable'
import { SkinShopScreen, type SkinShopScreenProps } from '@/ui/screens/skin-shop-screen'
import { WardrobeShopScreen, type WardrobeShopScreenProps } from '@/ui/screens/wardrobe-shop-screen'

export interface ShopScreenProps {
  /** The skins of the weapons, and the pieces of the soldier. */
  weapons: Omit<SkinShopScreenProps, 'onBack'>
  character: Omit<WardrobeShopScreenProps, 'onBack' | 'opened'>
  /** A weapon in its skin, or a chest, shown on a tile; absent where the game draws nothing. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** The skin to open first, as `collection:number`: a gift to take. */
  at?: string
  onBack: () => void
}

type Section = 'weapons' | 'character'
type Tile = Section | 'crates'

/** What the tiles show: a skin, a soldier and a chest of the game, and the largest share off a whole skin. */
const SHOWN = {
  weapon: 'rifle',
  skin: 'lion-royal',
  chest: 'loot/chest-royal',
  outfit: outfitOf('gardiens', 1) ?? SOLD_OUTFITS[0]!,
  most: Math.round(Math.max(...Object.values(OUTFIT_DISCOUNTS)) * 100),
}

interface SectionsProps extends Pick<ShopScreenProps, 'character' | 'createShowcase' | 'onBack'> {
  onOpen: (section: Section) => void
}

function Sections({ character, createShowcase, onOpen, onBack }: SectionsProps) {
  const weapon = useRef<HTMLCanvasElement>(null)
  const soldier = useRef<HTMLCanvasElement>(null)
  const chest = useRef<HTMLCanvasElement>(null)
  /** The tile under the pointer, or the focus: its picture is the one turning. */
  const [over, setOver] = useState<Tile | null>(null)

  const { preview: shownWeapon } = useLivePreview(createShowcase, weapon, (showcase) => showcase.weapon(SHOWN.weapon, SHOWN.skin))
  const { preview: shownSoldier } = useLivePreview(character.createPreview, soldier, (preview) => preview.show(SHOWN.outfit.pieces))
  const { preview: shownChest } = useLivePreview(createShowcase, chest, (showcase) => showcase.model(SHOWN.chest))

  useTurntable(over === 'weapons', (angle) => shownWeapon?.turn(angle))
  useTurntable(over === 'character', (angle) => shownSoldier?.turn(angle))
  useTurntable(over === 'crates', (angle) => shownChest?.turn(angle))

  const watched = (tile: Tile) => ({
    onPointerEnter: () => setOver(tile),
    onPointerLeave: () => setOver(null),
    onFocus: () => setOver(tile),
    onBlur: () => setOver(null),
  })

  return (
    <PageScreen title="BOUTIQUE" subtitle="Choisissez ce que vous voulez acheter" full onBack={onBack}>
      <div className="shop__sections">
        <PreviewTile
          title="Skins d’armes"
          subtitle="Un skin pour une arme, ou pour toutes à la fois."
          onClick={() => onOpen('weapons')}
          {...watched('weapons')}
        >
          <canvas ref={weapon} />
        </PreviewTile>
        <PreviewTile
          title="Skins personnage"
          subtitle={`Skin complet : jusqu’à ${SHOWN.most}\u00a0% de moins, ou ses pièces une à une.`}
          tag={character.account?.gifts.length ? 'Cadeau' : undefined}
          onClick={() => onOpen('character')}
          {...watched('character')}
        >
          <canvas ref={soldier} />
        </PreviewTile>
        <PreviewTile title="Caisses" subtitle="Des caisses à ouvrir pour débloquer des skins et des pièces." tag="Bientôt" disabled {...watched('crates')}>
          <canvas ref={chest} />
        </PreviewTile>
      </div>
    </PageScreen>
  )
}

export function ShopScreen({ weapons, character, createShowcase, at, onBack }: ShopScreenProps) {
  /** The shop opened, `null` while the ways in are shown. */
  const [section, setSection] = useState<Section | null>(at ? 'character' : null)

  if (section === 'weapons') return <SkinShopScreen {...weapons} onBack={() => setSection(null)} />
  if (section === 'character') return <WardrobeShopScreen {...character} opened={at} onBack={() => setSection(null)} />

  return <Sections character={character} createShowcase={createShowcase} onOpen={setSection} onBack={onBack} />
}
