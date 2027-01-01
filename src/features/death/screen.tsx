import { createPortal } from "react-dom"
import { CHANCE_SECONDS, secondChancePrice } from "@/data/second-chance"
import { formatNumber } from "@/lib/format"
import { Button } from "@/components/ui/button"
import { Kicker } from "@/components/ui/kicker"
import { ProgressBar } from "@/components/ui/progress-bar"
import { RoyIcon } from "@/components/game/roy-icon"

export interface DeathScreenProps {
  open: boolean
  /** The wave the player fell on: it sets the price. */
  wave: number
  /** The ROY the player holds. */
  credits: number
  /** Seconds left to make up one's mind, out of the twenty the game gives. */
  left: number
  /** The payment is under way: the button waits. */
  paying?: boolean
  /** Pays the second wind and gets back up where the player fell. */
  onAccept: () => void
  /** Gets back up without a second wind, as the game allows it. */
  onDecline: () => void
}

/**
 * The player fell, with one second wind to buy: the scene drains of colour and goes dark, as the old games wrote their loss;
 * then the price of getting up where they fell, and the way back without it. Twenty seconds, once in a run.
 */
export const DeathScreen = ({ open, wave, credits, left, paying = false, onAccept, onDecline }: DeathScreenProps) => {
  if (!open) return null
  const price = secondChancePrice(wave)
  const short = credits < price
  return createPortal(
    <div role="alertdialog" aria-modal="true" aria-label="Vous êtes mort" className="fixed inset-0 z-(--z-dialog) animate-fade-in outline-none">
      <span aria-hidden className="absolute inset-0 bg-void/60 backdrop-grayscale" />
      <span aria-hidden className="absolute inset-0 bg-dither" />
      <div className="absolute inset-x-0 top-[30%] flex flex-col items-center gap-24">
        <div className="flex w-full flex-col items-center gap-12 border-y-2 border-siege/70 bg-void/60 py-20">
          <Kicker tone="siege">Vague {formatNumber(wave)}</Kicker>
          <h2 className="font-display text-6xl leading-none tracking-[var(--track-tight)] text-text uppercase">Vous êtes mort</h2>
        </div>
        <div className="flex w-[calc(440*var(--ui-unit))] flex-col items-center gap-10">
          <ProgressBar value={left} max={CHANCE_SECONDS} tone="siege" size="lg" ariaLabel="Secondes pour décider" className="w-full" />
          <span className="font-mono text-xs text-text-dim">{Math.ceil(left)} s pour vous relever où vous êtes tombé</span>
          <Button variant="primary" size="lg" block icon="wind" disabled={short || paying || left <= 0} onClick={onAccept}>
            Second souffle · {formatNumber(price)}
            <RoyIcon className="size-20" />
          </Button>
          {short ? <span className="text-xs text-text-dim">Fonds insuffisants : il faudrait {formatNumber(price)} ROY.</span> : null}
          <Button size="lg" block icon="play" onClick={onDecline}>
            Réapparaître
          </Button>
        </div>
      </div>
    </div>,
    document.body,
  )
}
