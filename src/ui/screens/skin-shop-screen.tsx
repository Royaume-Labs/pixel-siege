/*
 * BOUTIQUE: the skins for sale, then the page of one: what it is on the left,
 * the weapon in hand on the right. Bought on a confirmation: never in one click.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { KINGDOM_ARMS } from '../../game/data/kingdom-arms.ts'
import { ALL_WEAPONS, COMMON_SKIN, skinFile, SKIN_RARITIES, skinKey, skinPrice, skinsOf, type SkinDefinition } from '../../game/data/skins.ts'
import type { SkinAccount, SkinPurchase } from '../../shared/types/skins.ts'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { ConfirmDialog } from '../components/confirm-dialog.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { RoyIcon } from '../components/roy-icon.tsx'
import { formatNumber } from './hud-format.ts'

/** The weapon drawn by the game on the canvas it is given. */
export interface SkinPreview {
  show: (weapon: string, skin: string) => Promise<void>
  dispose: () => void
}

export interface SkinShopScreenProps {
  /** `null` until the server has answered. */
  account: SkinAccount | null
  createPreview: (canvas: HTMLCanvasElement) => SkinPreview
  onBuy: (weapon: string, skin: string) => Promise<SkinPurchase | 'failed'>
  onWear: (weapon: string, skin: string) => void
  onRefresh: () => void
  onBack: () => void
}

/** A skin on sale, with the weapon that shows it. */
interface Offer {
  weapon: string
  skin: SkinDefinition
}

const WEAPONS = Object.keys(KINGDOM_ARMS)

/** The universal skins, or the ones made for this weapon. */
function offersOf(filter: string): Offer[] {
  const weapon = filter === ALL_WEAPONS ? WEAPONS[0]! : filter
  return skinsOf(weapon)
    .filter((skin) => skin.id !== COMMON_SKIN && !!skin.universal === (filter === ALL_WEAPONS))
    .map((skin) => ({ weapon, skin }))
}

const REFUSALS: Readonly<Record<string, string>> = {
  insufficient: 'Pas assez de ROY.',
  'unknown-player': 'Aucun compte ROY : connectez-vous d’abord au casino.',
  failed: 'Achat impossible pour le moment.',
}

const tint = (color: string) => ({ '--rarity': color }) as CSSProperties

/** A reel of film, for a skin that moves. */
const FILM = 'M1 2h10v1H1zM1 9h10v1H1zM2 3h2v2H2zM6 3h2v2H6zM10 3h1v2h-1zM2 7h2v2H2zM6 7h2v2H6zM10 7h1v2h-1z'
/** A spark, for a skin that shines. */
const SPARK = 'M5 0h2v4h4v2H7v6H5V6H1V4h4z'

const appliesTo = ({ weapon, skin }: Offer) => (skin.universal ? 'Toutes les armes' : KINGDOM_ARMS[weapon]!.name)

/** What makes a skin more than a colour: it moves, or it shines. */
const BADGES: Readonly<
  Record<
    'anim' | 'glow',
    {
      label: string
      title: string
    }
  >
> = {
  anim: { label: 'ANIMÉ', title: 'Skin animé' },
  glow: { label: 'LUMINEUX', title: 'Skin lumineux' },
}

function badges(skin: SkinDefinition) {
  return (Object.keys(BADGES) as ('anim' | 'glow')[])
    .filter((effect) => skin[effect])
    .map((effect) => (
      <span key={effect} className={`skin-shop__badge skin-shop__badge--${effect}`} title={BADGES[effect].title}>
        <svg viewBox="0 0 12 12" shapeRendering="crispEdges" aria-hidden="true">
          <path fill="currentColor" fillRule="evenodd" d={effect === 'anim' ? FILM : SPARK} />
        </svg>
        {BADGES[effect].label}
      </span>
    ))
}

export function SkinShopScreen({ account, createPreview, onBuy, onWear, onRefresh, onBack }: SkinShopScreenProps) {
  /** Place of the skin shown, in the list of the filter; -1 while the list is shown. */
  const [offerAt, setOfferAt] = useState(-1)
  /** Weapon whose skins are listed, or the universal ones. */
  const [filter, setFilter] = useState(ALL_WEAPONS)
  /** Weapon the universal skin is tried on. */
  const [example, setExample] = useState(0)
  const [asking, setAsking] = useState(false)
  const [buying, setBuying] = useState(false)
  const [note, setNote] = useState('')
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = useRef<SkinPreview | null>(null)

  // The casino moves the balance too.
  useEffect(() => {
    onRefresh()
  }, [onRefresh])

  const offers = offersOf(filter)
  // Shown again from the list when the filter changed under it.
  const offer = offers[offerAt] ?? null
  const open = offer !== null
  const shown = offer?.skin.universal ? WEAPONS[example]! : offer?.weapon
  const skinId = offer?.skin.id

  useEffect(() => {
    if (!open) return

    preview.current = createPreview(canvas.current!)
    return () => {
      preview.current?.dispose()
      preview.current = null
    }
  }, [open, createPreview])

  useEffect(() => {
    if (!shown || !skinId) return

    preview.current?.show(shown, skinId).catch((error: unknown) => console.error('Cannot show a skin', error))
  }, [shown, skinId])

  const owns = ({ weapon, skin }: Offer) => !!account?.owned.includes(skinKey(weapon, skin.id))
  const worn = ({ weapon, skin }: Offer) => (skin.universal ? WEAPONS : [weapon]).every((id) => account?.equipped[id] === skin.id)

  const balance = (
    <p className="skin-shop__balance">
      <RoyIcon />
      {account?.balance == null ? '—' : formatNumber(account.balance)}
    </p>
  )

  const price = ({ weapon, skin }: Offer) => (
    <>
      <RoyIcon />
      {formatNumber(skinPrice(weapon, skin.id)!)}
    </>
  )

  if (offer === null) {
    return (
      <PageScreen title="BOUTIQUE" subtitle="Skins d’armes" full onBack={onBack}>
        {balance}
        <label className="skin-shop__filter">
          Skins pour
          <select value={filter} onChange={(event) => setFilter(event.target.value)}>
            <option value={ALL_WEAPONS}>Toutes les armes</option>
            {WEAPONS.map((id) => (
              <option key={id} value={id}>
                {KINGDOM_ARMS[id]!.name}
              </option>
            ))}
          </select>
        </label>
        <div className="skin-shop__offers">
          {offers.map((entry, at) => {
            const { color, name } = SKIN_RARITIES[entry.skin.rarity]
            return (
              <CardButton
                key={skinKey(entry.weapon, entry.skin.id)}
                className="ui-card skin-shop__card"
                style={tint(color)}
                title={entry.skin.name}
                description={
                  <>
                    <img className="skin-shop__icon" src={skinFile(entry.weapon, entry.skin.id, '-icon')} alt="" loading="lazy" />
                    <b className="skin-shop__rarity">{name}</b> {badges(entry.skin)}
                    <br />
                    {appliesTo(entry)}
                    <br />
                    {owns(entry) ? 'Possédé' : price(entry)}
                  </>
                }
                onClick={() => {
                  setOfferAt(at)
                  setExample(0)
                  setNote('')
                }}
              />
            )
          })}
        </div>
      </PageScreen>
    )
  }

  const { skin, weapon } = offer
  const rarity = SKIN_RARITIES[skin.rarity]
  const target = skin.universal ? ALL_WEAPONS : weapon

  // From one skin to the next without closing its preview.
  const step = (way: number) => {
    setExample(0)
    setNote('')
    setOfferAt((offerAt + way + offers.length) % offers.length)
  }

  const buy = async () => {
    setAsking(false)
    setBuying(true)
    const result = await onBuy(weapon, skin.id)
    setBuying(false)
    setNote(REFUSALS[result] ?? '')
  }

  return (
    <PageScreen title={skin.name} subtitle={rarity.name} full onBack={() => setOfferAt(-1)}>
      {balance}
      <div className="locker" style={tint(rarity.color)}>
        <div className="locker__skins skin-shop__info">
          <dl>
            <dt>Rareté</dt>
            <dd>
              <b className="skin-shop__rarity">{rarity.name}</b>
            </dd>
            <dt>Applicable sur</dt>
            <dd>{appliesTo(offer)}</dd>
            {(skin.anim || skin.glow) && (
              <>
                <dt>Effet</dt>
                <dd>{badges(skin)}</dd>
              </>
            )}
            <dt>Prix</dt>
            <dd>{price(offer)}</dd>
          </dl>
          <div className="skin-shop__nav" role="group" aria-label="Parcourir les skins">
            <Button onClick={() => step(-1)}>PRÉCÉDENT</Button>
            <Button onClick={() => step(1)}>SUIVANT</Button>
          </div>
          {skin.universal && <Button onClick={() => setExample((at) => (at + 1) % WEAPONS.length)}>CHANGER L’ARME D’EXEMPLE</Button>}
          <Button variant="primary" disabled={!account || buying || worn(offer)} onClick={() => (owns(offer) ? onWear(target, skin.id) : setAsking(true))}>
            {worn(offer) ? 'ÉQUIPÉ' : owns(offer) ? 'ÉQUIPER' : 'ACHETER'}
          </Button>
          <p className="skin-shop__note" role="status">
            {note}
          </p>
        </div>
        <figure className="skin-shop__view">
          <canvas ref={canvas} className="live-preview" role="img" aria-label={`${skin.name} sur ${KINGDOM_ARMS[shown!]!.name}`} />
          <figcaption>{KINGDOM_ARMS[shown!]!.name}</figcaption>
        </figure>
      </div>
      {asking && (
        <ConfirmDialog
          title="Acheter ce skin ?"
          message={`${skin.name} (${appliesTo(offer)}) : ${formatNumber(skinPrice(weapon, skin.id)!)} ROY`}
          confirmLabel="ACHETER"
          onConfirm={() => void buy()}
          onCancel={() => setAsking(false)}
        />
      )}
    </PageScreen>
  )
}
