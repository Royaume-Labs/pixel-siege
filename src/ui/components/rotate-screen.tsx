import { Button } from './button.tsx'

export interface RotateScreenProps {
  /** Takes the full screen, which locks landscape where the browser can. */
  onFullscreen(): void
}

/** Covers an upright screen: the game is only played sideways. */
export function RotateScreen({ onFullscreen }: RotateScreenProps) {
  return (
    <div className="rotate-screen" role="alertdialog" aria-label="Écran">
      <span className="rotate-screen__phone" aria-hidden="true" />
      <h2>Tournez votre écran</h2>
      <p>Pixel Siege se joue en mode paysage.</p>
      {/* Not on an iPhone, which has no full screen to give. */}
      {document.fullscreenEnabled && (
        <Button onClick={onFullscreen}>PLEIN ÉCRAN</Button>
      )}
    </div>
  )
}
