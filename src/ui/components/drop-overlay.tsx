import type { DropHud } from '../../shared/types/hud.ts'
import '../styles/drop.css'

export interface DropOverlayProps {
  drop: DropHud
  touch: boolean
  jumpKey: string
  skipKey: string
  visionKey: string
  onAct(): void
  onSkip(): void
}

const PROMPTS = { stand: 'Se lever', jump: 'Sauter' }

/** What is read over the arrival: briefing, light, orders and prompts. */
export function DropOverlay({
  drop,
  touch,
  jumpKey,
  skipKey,
  visionKey,
  onAct,
  onSkip,
}: DropOverlayProps) {
  const aboard = ['seated', 'standing', 'queued', 'running'].includes(
    drop.stage,
  )
  return (
    <div className="drop">
      <div className="drop__fade" style={{ opacity: drop.fade }} />
      {drop.line && <p className="drop__line">{drop.line}</p>}
      {!drop.opening && aboard && (
        <div className={`drop__light drop__light--${drop.light}`}>
          <span />
          {drop.countdown > 0 ? `Saut dans ${drop.countdown} s` : 'Sautez !'}
        </div>
      )}
      {drop.flare && (
        <p className="drop__radio">
          Haut-parleur : « Fumigène lancé. Posez-vous sur la fumée. »
        </p>
      )}
      {drop.jumpOrder && (
        <p className="drop__radio">
          Largueur : « C’est bon, tu peux sauter ! »
        </p>
      )}
      {drop.stage === 'canopy' && (
        <p className="drop__hint">
          Dirigez le parachute vers la fumée
          {!touch && ` · ${visionKey} : vision nocturne`}
        </p>
      )}
      {drop.prompt && (
        <button type="button" className="drop__prompt" onClick={onAct}>
          {!touch && <kbd>{jumpKey}</kbd>}
          {PROMPTS[drop.prompt]}
        </button>
      )}
      {drop.skip && drop.stage !== 'landed' && (
        <button type="button" className="drop__skip" onClick={onSkip}>
          {!touch && <kbd>{skipKey}</kbd>}
          Passer
          {drop.skip.players > 1 &&
            ` (${drop.skip.votes}/${drop.skip.players})`}
        </button>
      )}
    </div>
  )
}

export function NightVision() {
  return <div className="night-vision" aria-hidden="true" />
}
