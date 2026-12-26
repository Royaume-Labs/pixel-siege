import { useInstallPrompt } from '../hooks/use-install-prompt.ts'
import { Button } from './button.tsx'

/** Proposes to keep the game on the home screen, where it has all of it. */
export function InstallPrompt() {
  const { way, install, dismiss } = useInstallPrompt()
  if (!way) return null

  return (
    <aside className="install-prompt" aria-label="Installer le jeu">
      <p>
        {way === 'share'
          ? 'Installez le jeu : touchez Partager, puis « Sur l’écran d’accueil ».'
          : 'Installez le jeu pour y jouer en plein écran.'}
      </p>
      {way === 'prompt' && <Button onClick={install}>INSTALLER</Button>}
      <Button onClick={dismiss}>PLUS TARD</Button>
    </aside>
  )
}
