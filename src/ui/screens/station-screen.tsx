import { useEffect, useRef, useState, type ReactNode } from 'react'
import type {
  HudOffer,
  HudStation,
  StationOrder,
} from '../../shared/types/hud.ts'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { Heading } from '../components/heading.tsx'
import { Panel } from '../components/panel.tsx'
import { RoyIcon } from '../components/roy-icon.tsx'
import { Screen } from '../components/screen.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { formatNumber } from './hud-format.ts'

export interface StationScreenProps {
  station: HudStation
  /** `null` while the ROY balance is unknown. */
  credits: number | null
  /** Seconds before the next wave takes the stations away. */
  seconds?: number | null
  multiplayer?: boolean
  onBuy: (order: StationOrder) => void
  onClose: () => void
}

const TITLES = {
  supply: 'RAVITAILLEMENT',
  workbench: 'ÉTABLI D’AMÉLIORATION',
  armory: 'ARMURERIE',
}

const Price = ({ value }: { value: number }) => (
  <span className="ui-shop__price">
    <RoyIcon />
    {formatNumber(value)} ROY
  </span>
)

/** What the station the player stands at sells. */
export function StationScreen({
  station,
  credits,
  seconds = null,
  multiplayer = false,
  onBuy,
  onClose,
}: StationScreenProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  useEscape(onClose)
  useEffect(() => rootRef.current!.querySelector('button')!.focus(), [])

  const short = (price: number) => credits !== null && credits < price
  const balance = `Votre solde : ${credits === null ? '—' : formatNumber(credits)} ROY`
  const title = TITLES[station.kind]

  return (
    <Screen
      label={title}
      veil={multiplayer ? 'dim' : 'blur'}
      className="ui-screen--centered"
      hints={[
        { keys: 'Tab', label: 'Naviguer' },
        { keys: 'Entrée', label: 'Acheter' },
        { keys: 'Échap', label: 'Fermer' },
      ]}
    >
      <Heading
        level={1}
        title={title}
        subtitle={
          seconds === null
            ? balance
            : `${balance} · prochaine vague dans ${seconds} s`
        }
      />
      <div ref={rootRef} className={`ui-station ui-station--${station.kind}`}>
        {station.kind === 'workbench' ? (
          <Workbench station={station} short={short} onBuy={onBuy} />
        ) : (
          <div className="ui-card-grid ui-card-grid--picks">
            {station.offers.map((offer: HudOffer, index) => (
              <CardButton
                key={offer.id}
                title={
                  <>
                    <img
                      className="ui-shop__preview"
                      src={offer.image}
                      alt=""
                    />
                    {offer.name}
                  </>
                }
                description={
                  <>
                    {offer.detail}
                    {offer.sold ? (
                      <span className="ui-shop__price">{offer.sold}</span>
                    ) : (
                      <Price value={offer.price} />
                    )}
                  </>
                }
                disabled={offer.sold !== null || short(offer.price)}
                onClick={() =>
                  onBuy(
                    station.kind === 'armory'
                      ? { type: 'weapon', index }
                      : { type: offer.id as 'ammo' | 'medkit' | 'grenade' },
                  )
                }
              />
            ))}
          </div>
        )}
        {station.kind === 'armory' && station.canThrow && (
          <div
            className="ui-station__throw"
            role="group"
            aria-label="Acheter et la lancer"
          >
            {station.offers.map((offer, index) => (
              <Button
                key={offer.id}
                disabled={short(offer.price)}
                onClick={() => onBuy({ type: 'weapon', index, drop: true })}
              >
                Acheter et lancer : {offer.name}
              </Button>
            ))}
          </div>
        )}
        <Button onClick={onClose}>Fermer</Button>
      </div>
    </Screen>
  )
}

type WorkbenchStation = Extract<HudStation, { kind: 'workbench' }>

const Rarity = ({
  name,
  color,
}: {
  name: string
  color: string
}): ReactNode => <span style={{ color }}>{name}</span>

function Workbench({
  station,
  short,
  onBuy,
}: {
  station: WorkbenchStation
  short: (price: number) => boolean
  onBuy: (order: StationOrder) => void
}) {
  const [picked, setPicked] = useState(station.weapons[0]?.slot ?? 0)
  const weapon =
    station.weapons.find(({ slot }) => slot === picked) ?? station.weapons[0]
  if (!weapon) return <p>Aucune arme à améliorer.</p>
  const tunes = station.tunes[weapon.slot] ?? []

  return (
    <>
      <div className="ui-station__bench">
        <div className="ui-station__weapons" role="group" aria-label="Arme">
          {station.weapons.map((carried) => (
            <Panel
              as="button"
              type="button"
              key={carried.slot}
              className="ui-station__weapon"
              aria-pressed={carried.slot === weapon.slot}
              onClick={() => setPicked(carried.slot)}
            >
              <img src={carried.image} alt="" />
              <span>
                {carried.name}
                <br />
                <Rarity {...carried.rarity} />
              </span>
            </Panel>
          ))}
        </div>
        <Panel className="ui-station__stats">
          <img className="ui-station__picture" src={weapon.image} alt="" />
          <table>
            <thead>
              <tr>
                <th scope="col">{weapon.name}</th>
                <th scope="col">Actuel</th>
                <th scope="col">Après</th>
              </tr>
            </thead>
            <tbody>
              {tunes.map((tune) => (
                <tr key={tune.stat}>
                  <th scope="row">{tune.name}</th>
                  <td>{tune.now}</td>
                  <td className="ui-station__next">{tune.next}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {weapon.upgrade ? (
            <Button
              disabled={short(weapon.upgrade.price)}
              onClick={() => onBuy({ type: 'rarity', slot: weapon.slot })}
            >
              <Rarity {...weapon.rarity} /> → <Rarity {...weapon.upgrade.to} />{' '}
              <Price value={weapon.upgrade.price} />
            </Button>
          ) : (
            <p>
              <Rarity {...weapon.rarity} /> : rareté maximale
            </p>
          )}
        </Panel>
      </div>
      <div className="ui-card-grid ui-station__tunes">
        {tunes.map((tune) => {
          const full = tune.level >= tune.levels
          return (
            <CardButton
              key={tune.stat}
              title={tune.name}
              description={
                <>
                  <span
                    className="ui-station__levels"
                    role="img"
                    aria-label={`Niveau ${tune.level} sur ${tune.levels}`}
                  >
                    {'■'.repeat(tune.level)}
                    {'□'.repeat(tune.levels - tune.level)}
                  </span>
                  {full ? (
                    <span className="ui-shop__price">MAX</span>
                  ) : (
                    <Price value={tune.price} />
                  )}
                </>
              }
              disabled={full || short(tune.price)}
              onClick={() =>
                onBuy({ type: 'tune', slot: weapon.slot, stat: tune.stat })
              }
            />
          )
        })}
      </div>
    </>
  )
}
