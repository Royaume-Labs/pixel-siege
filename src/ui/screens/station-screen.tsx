import { useEffect, useRef, useState } from "react"
import type { HudStation, StationOrder } from "@/shared/types/hud"
import { Button } from "@/ui/components/button"
import { CardButton } from "@/ui/components/card-button"
import { Heading } from "@/ui/components/heading"
import { RoyIcon } from "@/ui/components/roy-icon"
import { Screen } from "@/ui/components/screen"
import { useEscape } from "@/ui/hooks/use-escape"
import { formatNumber } from "@/ui/screens/hud-format"

export interface StationScreenProps {
  station: HudStation
  /** `null` while the ROY balance is unknown. */
  credits: number | null
  /** Seconds before the next wave takes the stations away. */
  seconds?: number | null
  multiplayer?: boolean
  onBuy: (order: StationOrder) => void
  /** The beacon: the next wave starts at once. */
  onCall: () => void
  onClose: () => void
}

const TITLES = { supply: "RAVITAILLEMENT", workbench: "ÉTABLI", armory: "ARMURERIE", beacon: "BALISE D’APPEL" }

const Price = ({ value }: { value: number }) => (
  <span className="ui-shop__price">
    <RoyIcon />
    {formatNumber(value)} ROY
  </span>
)

/** The tiers of a characteristic: the ones reached lit. */
export const Tiers = ({ level, levels }: { level: number; levels: number }) => {
  return (
    <span className="ui-tiers" role="img" aria-label={`Niveau ${formatNumber(level)} sur ${formatNumber(levels)}`}>
      {Array.from({ length: levels }, (_, index) => (
        <span key={index} className={index < level ? "is-on" : ""} />
      ))}
    </span>
  )
}

/**
 * What the station the player stands at sells. A card is picked first, then
 * bought with the button under the cards: nothing is paid on one click. The
 * beacon sells nothing: it calls the next wave.
 */
export const StationScreen = ({ station, credits, seconds = null, multiplayer = false, onBuy, onCall, onClose }: StationScreenProps) => {
  const rootRef = useRef<HTMLDivElement>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [slot, setSlot] = useState(0)
  useEscape(onClose)
  useEffect(() => rootRef.current!.querySelector("button")!.focus(), [])

  const short = (price: number) => credits !== null && credits < price
  const balance = `${credits === null ? "?" : formatNumber(credits)} ROY`
  const title = TITLES[station.kind]
  const veil = multiplayer ? "dim" : "blur"
  const hints = [{ keys: "Échap", label: "Fermer" }]

  if (station.kind === "beacon") {
    return (
      <Screen label={title} veil={veil} className="ui-screen--centered" hints={hints}>
        <Heading
          level={1}
          title={title}
          subtitle={`Vague ${formatNumber(station.next)} à l’appel${seconds === null ? "" : `, sinon dans ${formatNumber(seconds)} s`}`}
        />
        <div ref={rootRef} className="ui-station ui-station--beacon">
          <p className="ui-note">La pause s’achève : la vague part sur-le-champ, et ses premiers zombies remontent du sol là où la foudre frappera.</p>
          {multiplayer && <p className="ui-note">L’escouade entière passe à la vague suivante.</p>}
          <div className="ui-station__row">
            <Button variant="primary" onClick={onCall}>
              APPELER LA VAGUE
            </Button>
            <Button onClick={onClose}>Fermer</Button>
          </div>
        </div>
      </Screen>
    )
  }

  const weapon = station.kind === "workbench" ? (station.weapons.find((carried) => carried.slot === slot) ?? station.weapons[0]) : undefined

  /** The cards of the station, each with the order it stands for. */
  const cards =
    station.kind === "workbench"
      ? weapon
        ? [
            ...(station.tunes[weapon.slot] ?? []).map((tune) => {
              const full = tune.level >= tune.levels
              return {
                key: tune.stat as string,
                name: tune.name,
                image: null,
                detail: full ? tune.locked : <Tiers level={tune.level} levels={tune.levels} />,
                price: full ? null : tune.price,
                change: `${tune.now} → ${tune.next}`,
                order: { type: "tune", slot: weapon.slot, stat: tune.stat } as StationOrder,
              }
            }),
            {
              key: "rarity",
              name: "RARETÉ",
              image: null,
              detail: <span style={{ color: weapon.rarity.color }}>{weapon.rarity.name}</span>,
              price: weapon.upgrade?.price ?? null,
              change: weapon.upgrade ? `${weapon.rarity.name} → ${weapon.upgrade.to.name}` : "",
              order: { type: "rarity", slot: weapon.slot } as StationOrder,
            },
          ]
        : []
      : station.offers.map((offer, index) => ({
          key: offer.id,
          name: offer.name,
          image: offer.image,
          detail: offer.sold ?? offer.detail,
          // A weapon already held can still be bought for a teammate.
          price: offer.sold && !(station.kind === "armory" && station.canThrow) ? null : offer.price,
          held: offer.sold !== null,
          change: "",
          order: (station.kind === "armory" ? { type: "weapon", index } : { type: offer.id }) as StationOrder,
        }))

  const choice = cards.find(({ key }) => key === picked && key !== null)
  const price = choice?.price ?? null
  const ready = price !== null && !short(price) && !(choice && "held" in choice && choice.held)
  const buy = (order: StationOrder) => {
    onBuy(order)
    if (order.type === "reroll") setPicked(null)
  }

  return (
    <Screen label={title} veil={veil} className="ui-screen--centered" hints={hints}>
      <Heading level={1} title={title} subtitle={seconds === null ? balance : `${balance} · vague dans ${seconds} s`} />
      <div ref={rootRef} className="ui-station">
        {station.kind === "workbench" && (
          <div className="ui-station__row" role="group" aria-label="Arme">
            {station.weapons.map((carried) => (
              <Button key={carried.slot} aria-pressed={carried.slot === weapon?.slot} onClick={() => setSlot(carried.slot)}>
                <img className="ui-station__weapon" src={carried.image} alt="" />
                {carried.name}
              </Button>
            ))}
          </div>
        )}
        <div className={`ui-card-grid ui-card-grid--picks ui-station__cards ui-station__cards--${station.kind}`}>
          {cards.map((card) => (
            <CardButton
              key={card.key}
              aria-pressed={card.key === picked}
              title={
                <>
                  {card.image && <img className="ui-shop__preview" src={card.image} alt="" />}
                  {card.name}
                </>
              }
              description={
                <>
                  {card.detail}
                  {card.price !== null && <Price value={card.price} />}
                </>
              }
              disabled={card.price === null}
              onClick={() => setPicked(card.key)}
            />
          ))}
        </div>
        {station.kind === "workbench" && <p className="ui-station__change">{choice?.change || "Choisis une amélioration"}</p>}
        <div className="ui-station__row">
          <Button variant="primary" disabled={!ready} onClick={() => buy(choice!.order)}>
            ACHETER
          </Button>
          {station.kind === "armory" && station.canThrow && (
            <Button disabled={!choice || short(choice.price ?? Infinity)} onClick={() => buy({ ...choice!.order, drop: true } as StationOrder)}>
              LANCER
            </Button>
          )}
          {station.kind === "armory" && station.reroll !== undefined && (
            <Button disabled={short(station.reroll)} onClick={() => buy({ type: "reroll" })}>
              AUTRES ARMES <Price value={station.reroll} />
            </Button>
          )}
          <Button onClick={onClose}>Fermer</Button>
        </div>
        {station.kind === "armory" && !!station.resale?.length && (
          <>
            <h2 className="ui-section">Revendre</h2>
            <p className="ui-note">Jusqu’à la prochaine vague, l’armurerie reprend une arme achetée pendant cette pause.</p>
            <div className="ui-station__row" role="group" aria-label="Revendre">
              {station.resale.map((weapon) => (
                <Button key={weapon.slot} onClick={() => buy({ type: "sell", slot: weapon.slot })}>
                  REVENDRE {weapon.name} <Price value={weapon.price} />
                </Button>
              ))}
            </div>
          </>
        )}
      </div>
    </Screen>
  )
}
