/*
 * A tile of the workbench in the locker: one characteristic of the weapon, its
 * levels out of four, what the next one changes, and the two clicks it takes
 * to buy it. Shut until a level, or full, it says so and sells nothing.
 * Without a price, it is only read, as in the inventory of a run.
 */

import { Button } from "@/ui/components/button"
import { BuyFor } from "@/ui/components/outfit-price"
import { PadlockIcon } from "@/ui/components/padlock-icon"
import { Panel } from "@/ui/components/panel"
import { Tiers } from "@/ui/screens/station-screen"

export interface TuneTileProps {
  name: string
  level: number
  levels: number
  /** Said under the tiers: what a level changes at the workbench, the value reached where nothing is sold. */
  change: string
  /** Shut until a level: the padlock and what it waits for. */
  locked?: string
  /** The weapon holds all it can on this characteristic: what the station says of it. */
  full?: string
  /** The price of the next level; absent, the tile sells nothing. */
  price?: number
  /** `null` while the balance cannot be read: the server then decides. */
  balance?: number | null
  /** Nothing is bought before the balance is known. */
  ready?: boolean
  buying?: boolean
  onBuy?: () => void
}

export const TuneTile = ({ name, level, levels, change, locked, full, price, balance = null, ready = false, buying = false, onBuy }: TuneTileProps) => {
  const sold = price !== undefined
  const short = price !== undefined && balance !== null && balance < price

  return (
    <Panel className="ui-card locker-tune">
      <span className="ui-card__title">{name}</span>
      <span className="ui-card__description">
        <Tiers level={level} levels={levels} />
        <span className="locker-tune__change">{change}</span>
        {locked && (
          <span className="ui-option__badge">
            <PadlockIcon />
            {locked}
          </span>
        )}
        {full && <span className="locker-tune__full">{full}</span>}
        {!locked && !full && sold && (
          <Button size="small" disabled={!ready || buying || short} onClick={onBuy}>
            <BuyFor amount={price} />
          </Button>
        )}
      </span>
    </Panel>
  )
}
