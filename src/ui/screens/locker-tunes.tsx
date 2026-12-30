/*
 * The workbench of a weapon of a class, on the tab « Réglages », in the three
 * columns of the tab of attachments: the characteristics of the weapon on
 * the left, a line each with their four pips and the price of the next
 * level, the one chosen lit; on the right the card of the one chosen: its
 * level, what the next one changes, the price and the way to pay it, or the
 * level that opens it. A purchase is asked first and paid by the server, as
 * before. Nothing is decided here.
 */
import type { Tunes, TuneStat } from "@/game/data/stations"
import { TUNE_LEVELS, TUNES } from "@/game/data/stations"
import { tunesAt } from "@/game/data/progression"
import type { SkinAccount } from "@/shared/types/skins"
import { Button } from "@/ui/components/button"
import { PadlockIcon } from "@/ui/components/padlock-icon"
import { BuyFor } from "@/ui/components/outfit-price"
import { RoyPrice } from "@/ui/components/wardrobe-offer"
import { Tiers } from "@/ui/screens/station-screen"
import { formatNumber } from "@/ui/screens/hud-format"
import { lockedAt } from "@/ui/screens/level-up-wording"
import { homeTunePrice, tuneValue } from "@/ui/screens/locker-stats"
import { tuneCeiling, tuneLevel, tuneLimit, tunesOfWeapon, weaponOf } from "@/ui/screens/locker-wording"

export interface LockerTunesProps {
  weapon: {
    id: string
    rarity: number
    tunes: Tunes
  }
  /** The characteristic chosen, `null` before any is. */
  chosen: TuneStat | null
  /** Level of the player, which opens the tunes. */
  level: number
  onChoose: (stat: TuneStat) => void
}

export interface LockerTuneCardProps {
  weapon: LockerTunesProps["weapon"]
  chosen: TuneStat | null
  /** Level of the player, which opens the tunes. */
  level: number
  /** The name of the class, as the card says whose weapon it is. */
  classLabel: string
  /** The ROY of the player: `null` until the server has answered. */
  account: SkinAccount | null
  /** Buys one more level; absent, nothing is sold. */
  sold: boolean
  buying: boolean
  onBuy: (stat: TuneStat) => void
}

/** Whether the level of the player opens a characteristic today. */
const openAt = (stat: TuneStat, level: number) => tunesAt(level).includes(stat)

/** What a line of the list says under a characteristic: the price of the next level, what opens it, or that it is full. */
function State({ stat, weapon, level }: { stat: TuneStat; weapon: LockerTunesProps["weapon"]; level: number }) {
  const held = weapon.tunes[stat] ?? 0
  const price = homeTunePrice(stat, { id: weapon.id, rarity: weapon.rarity })

  if (!openAt(stat, level)) {
    const opened = tuneLevel(stat)
    return (
      <>
        <PadlockIcon />
        {opened !== undefined ? lockedAt(opened) : ""}
      </>
    )
  }
  if (held >= tuneLimit(weapon.rarity)) return (
    <>
      {tuneCeiling(weapon.rarity)}
    </>
  )

  return <RoyPrice amount={price} unit=" ROY" />
}

/** The list of the characteristics of the weapon, a line each: their pips, their name, what the next level waits for. */
export function LockerTunes({ weapon, chosen, level, onChoose }: LockerTunesProps) {
  return (
    <div className="attachment-list" role="group" aria-label="Réglages">
      {tunesOfWeapon(weapon.id).map((stat) => {
        const held = weapon.tunes[stat] ?? 0
        const shut = !openAt(stat, level)

        return (
          <button
            key={stat}
            type="button"
            className="attachment-choice attachment-choice--tune"
            aria-pressed={stat === chosen}
            data-locked={shut ? "true" : undefined}
            onClick={() => onChoose(stat)}
          >
            <Tiers level={held} levels={TUNE_LEVELS} />
            <span className="attachment-choice__name">{TUNES[stat].name}</span>
            <span className="attachment-choice__state attachment-choice__state--tune">
              <State stat={stat} weapon={weapon} level={level} />
            </span>
          </button>
        )
      })}
    </div>
  )
}

const NOTHING = "Choisissez une caractéristique pour voir ce que son prochain niveau change."

/** The card of the characteristic chosen: its level, what the next one changes, the price and the way to pay it. */
export function LockerTuneCard({ weapon, chosen, level, classLabel, account, sold, buying, onBuy }: LockerTuneCardProps) {
  const row = weaponOf(weapon.id)
  const held = chosen ? (weapon.tunes[chosen] ?? 0) : 0
  const full = chosen !== null && held >= tuneLimit(weapon.rarity)
  const shut = chosen !== null && !openAt(chosen, level)
  const opened = chosen ? tuneLevel(chosen) : undefined
  const price = chosen ? homeTunePrice(chosen, { id: weapon.id, rarity: weapon.rarity }) : 0
  const next = chosen ? { ...weapon.tunes, [chosen]: Math.min(TUNE_LEVELS, held + 1) } : weapon.tunes

  return (
    <aside className="outfit-page__panel ui-panel attachment-card attachment-card--tune" aria-label="Réglage">
      <p className="attachment-card__mount">RÉGLAGE</p>
      <p className="ui-title attachment-card__name">{chosen ? TUNES[chosen].name : "Aucun"}</p>
      {chosen && (
        <>
          <p className="attachment-card__line">
            Niveau {formatNumber(held)} sur {formatNumber(tuneLimit(weapon.rarity))}
          </p>
          {row && !full && (
            <ul className="attachment-card__list">
              <li className="attachment-card__up">
                <span className="attachment-card__arrow" aria-hidden="true">
                  ▲
                </span>
                <span className="attachment-card__label">Maintenant</span>
                <span className="attachment-card__values">{tuneValue(row, weapon.tunes, chosen)}</span>
              </li>
              <li className="attachment-card__up">
                <span className="attachment-card__arrow" aria-hidden="true">
                  ▲
                </span>
                <span className="attachment-card__label">Suivant</span>
                <span className="attachment-card__values">{tuneValue(row, next, chosen)}</span>
              </li>
            </ul>
          )}
          {full && <p className="ui-note">{tuneCeiling(weapon.rarity)}</p>}
          {shut && opened !== undefined && (
            <p className="ui-note attachment-card__lock">
              <PadlockIcon />
              {lockedAt(opened)}
            </p>
          )}
          {!full && !shut && (
            <>
              <p className="attachment-card__line">
                <RoyPrice amount={price} unit=" ROY" />
                {account?.balance !== null && account !== null && account.balance < price && " · Pas assez de ROY."}
              </p>
              <Button variant="primary" className="attachment-card__buy" disabled={!sold || buying} onClick={() => onBuy(chosen)}>
                <BuyFor amount={price} />
              </Button>
            </>
          )}
          <p className="ui-note attachment-card__note">
            {TUNES[chosen].name} de {classLabel}.
          </p>
        </>
      )}
      {chosen === null && <p className="ui-note">{NOTHING}</p>}
    </aside>
  )
}
