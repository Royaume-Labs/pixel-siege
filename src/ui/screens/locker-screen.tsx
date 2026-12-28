/*
 * CASIER: pick a weapon, or all of them, then one of the skins owned. It is
 * put on at once and shown on the right as its owner will see it in game.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { armIcon, KINGDOM_ARMS } from '@/game/data/kingdom-arms'
import { ALL_WEAPONS, COMMON_SKIN, SKIN_RARITIES, skinFile, skinKey, skinsOf } from '@/game/data/skins'
import type { SkinAccount } from '@/shared/types/skins'
import { Button } from '@/ui/components/button'
import { CardButton } from '@/ui/components/card-button'
import { PageScreen } from '@/ui/components/page-screen'
import type { SkinPreview } from '@/ui/screens/skin-shop-screen'

export interface LockerScreenProps {
  account: SkinAccount | null
  /** The first-person view drawn by the game. */
  createPreview: (canvas: HTMLCanvasElement) => SkinPreview
  onWear: (weapon: string, skin: string) => void
  onBack: () => void
}

/** How long each weapon is shown when all of them are dressed at once. */
export const SHOWN_MS = 2000
const WEAPONS = Object.keys(KINGDOM_ARMS)

const tint = (color: string) => ({ '--rarity': color }) as CSSProperties

export function LockerScreen({ account, createPreview, onWear, onBack }: LockerScreenProps) {
  const [target, setTarget] = useState<string | null>(null)
  const [picked, setPicked] = useState(COMMON_SKIN)
  const [turn, setTurn] = useState(0)
  const canvas = useRef<HTMLCanvasElement>(null)
  const preview = useRef<SkinPreview | null>(null)

  const open = target !== null
  const every = target === ALL_WEAPONS
  const shown = every ? WEAPONS[turn % WEAPONS.length]! : target

  useEffect(() => {
    if (!open) return

    preview.current = createPreview(canvas.current!)
    return () => {
      preview.current?.dispose()
      preview.current = null
    }
  }, [open, createPreview])

  useEffect(() => {
    if (shown === null) return

    preview.current?.show(shown, picked).catch((error: unknown) => console.error('Cannot show a skin', error))
  }, [shown, picked])

  useEffect(() => {
    if (!every) return

    const timer = setInterval(() => setTurn((count) => count + 1), SHOWN_MS)
    return () => clearInterval(timer)
  }, [every])

  const wornOn = (weapon: string) => account?.equipped[weapon] ?? COMMON_SKIN
  /** From one weapon to the next without going back to the list; `ALL_WEAPONS` lands on a weapon. */
  const step = (way: number) => {
    const at = WEAPONS.indexOf(target!)
    const next = at < 0 ? (way > 0 ? 0 : WEAPONS.length - 1) : (at + way + WEAPONS.length) % WEAPONS.length
    const id = WEAPONS[next]!
    setTarget(id)
    setPicked(wornOn(id))
    setTurn(0)
  }

  if (target === null) {
    const pick = (weapon: string) => {
      setTarget(weapon)
      setTurn(0)
      setPicked(weapon === ALL_WEAPONS ? COMMON_SKIN : wornOn(weapon))
    }
    return (
      <PageScreen title="CASIER" subtitle="Vos skins d’armes" full onBack={onBack}>
        <div className="skin-shop__weapons">
          <CardButton title="APPLIQUER À TOUTES" description="Un skin sur chaque arme" onClick={() => pick(ALL_WEAPONS)} />
          {WEAPONS.map((id) => {
            const worn = skinsOf(id).find((skin) => skin.id === wornOn(id))!
            const { color } = SKIN_RARITIES[worn.rarity]
            return (
              <CardButton
                key={id}
                className="skin-shop__card"
                style={tint(color)}
                title={
                  <>
                    <img className="locker__icon" src={armIcon(KINGDOM_ARMS[id]!.model)} alt="" />
                    {KINGDOM_ARMS[id]!.name}
                  </>
                }
                description={<b className="skin-shop__rarity">{worn.name}</b>}
                onClick={() => pick(id)}
              />
            )
          })}
        </div>
      </PageScreen>
    )
  }

  // What is owned and can go there: universal skins only, for all weapons.
  const owned = skinsOf(shown!).filter((skin) => skin.id === COMMON_SKIN || ((!every || skin.universal) && account?.owned.includes(skinKey(shown!, skin.id))))

  const worn = (skin: string) => (every ? WEAPONS.every((id) => wornOn(id) === skin) : wornOn(target) === skin)

  return (
    <PageScreen
      title={every ? 'TOUTES LES ARMES' : KINGDOM_ARMS[target]!.name}
      subtitle={every ? KINGDOM_ARMS[shown!]!.name : 'Skins possédés'}
      full
      onBack={() => setTarget(null)}
    >
      <div className="locker">
        <div className="locker__skins">
          {owned.map((skin) => {
            const { color, name } = SKIN_RARITIES[skin.rarity]
            return (
              <CardButton
                key={skin.id}
                className="skin-shop__card"
                style={tint(color)}
                aria-pressed={skin.id === picked}
                title={skin.name}
                description={
                  <>
                    {skin.id !== COMMON_SKIN && <img className="skin-shop__icon" src={skinFile(shown!, skin.id, '-icon')} alt="" loading="lazy" />}
                    <b className="skin-shop__rarity">{name}</b>
                    {worn(skin.id) && ' · Équipé'}
                  </>
                }
                onClick={() => {
                  setPicked(skin.id)
                  onWear(target, skin.id)
                }}
              />
            )
          })}
          <div className="skin-shop__nav locker__nav" role="group" aria-label="Parcourir les armes">
            <Button size="small" onClick={() => step(-1)}>
              PRÉCÉDENT
            </Button>
            <Button size="small" onClick={() => step(1)}>
              SUIVANT
            </Button>
          </div>
        </div>
        <canvas ref={canvas} className="live-preview" role="img" aria-label={`Vue à la première personne, ${KINGDOM_ARMS[shown!]!.name}`} />
      </div>
    </PageScreen>
  )
}
