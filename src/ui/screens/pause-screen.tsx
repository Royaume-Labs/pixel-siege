import { useState } from 'react'
import { ConfirmDialog } from '../components/confirm-dialog.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { ControlsSheet } from './controls-sheet.tsx'
import { EntryMenu } from './entry-menu.tsx'
import { InventoryScreen } from './inventory-screen.tsx'
import { SettingsScreen } from './settings-screen.tsx'

/**
 * Pause menu on the left of the run. Solo freezes the game, so the run is
 * blurred; in multiplayer it goes on and is only dimmed.
 *
 * @param {{
 *   run: { wave: number, waveCount: number, difficulty: string },
 *   multiplayer?: boolean,
 *   weapons: object[],
 *   mods: object[],
 *   settings: object,
 *   onSettingsChange: (settings: object) => void,
 *   onResume: () => void,
 *   onQuit: () => void,
 * }} props
 */
export function PauseScreen({
  run,
  multiplayer = false,
  weapons,
  mods,
  settings,
  onSettingsChange,
  onResume,
  onQuit,
}: {
    run: { wave: number; waveCount: number; difficulty: string }
    multiplayer?: boolean
    weapons: object[]
    mods: object[]
    settings: object
    onSettingsChange: (settings: object) => void
    onResume: () => void
    onQuit: () => void
  }) {
  // `null`, or the page or dialog opened from the menu.
  const [open, setOpen] = useState(null)
  const veil = multiplayer ? 'dim' : 'blur'
  const close = () => setOpen(null)

  useEscape(open ? undefined : onResume)

  if (open === 'inventory') {
    return (
      <InventoryScreen
        weapons={weapons}
        mods={mods}
        veil={veil}
        onBack={close}
      />
    )
  }
  if (open === 'settings') {
    return (
      <SettingsScreen
        settings={settings}
        onChange={onSettingsChange}
        veil={veil}
        onBack={close}
      />
    )
  }

  const progress = `Vague ${run.wave} sur ${run.waveCount}, ${run.difficulty}.`

  return (
    <EntryMenu
      label="Pause"
      title="PAUSE"
      subtitle={multiplayer ? 'La partie continue' : 'Partie en pause'}
      veil={veil}
      hints={[{ keys: 'Échap', label: 'Reprendre' }]}
      entries={[
        { label: 'REPRENDRE', brief: progress, onSelect: onResume },
        {
          label: 'INVENTAIRE',
          brief: 'Vos armes et vos mods.',
          onSelect: () => setOpen('inventory'),
        },
        {
          label: 'COMMANDES',
          brief: 'Clavier et souris.',
          onSelect: () => setOpen('controls'),
        },
        {
          label: 'PARAMÈTRES',
          brief: 'Audio, contrôles et affichage.',
          onSelect: () => setOpen('settings'),
        },
        {
          label: 'ABANDONNER',
          brief: 'Quitter la partie et revenir au menu.',
          onSelect: () => setOpen('quit'),
        },
      ]}
    >
      {open === 'controls' && <ControlsSheet onClose={close} />}
      {open === 'quit' && (
        <ConfirmDialog
          title="ABANDONNER ?"
          message="La progression de la partie sera perdue."
          confirmLabel="ABANDONNER"
          onConfirm={onQuit}
          onCancel={close}
        />
      )}
    </EntryMenu>
  )
}
