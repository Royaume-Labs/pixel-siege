import type { Settings } from '../../shared/types/settings.ts'
import type { HudRun } from './hud-types.ts'
import { useState } from 'react'
import { ConfirmDialog } from '../components/confirm-dialog.tsx'
import { useEscape } from '../hooks/use-escape.ts'
import { useIsTouch } from '../hooks/use-touch-screen.ts'
import { ControlsSheet } from './controls-sheet.tsx'
import { EntryMenu } from './entry-menu.tsx'
import { formatNumber } from './hud-format.ts'
import {
  InventoryScreen,
  type InventoryScreenProps,
} from './inventory-screen.tsx'
import { SettingsScreen } from './settings-screen.tsx'
import { TrophiesScreen, type TrophiesScreenProps } from './trophies-screen.tsx'

export interface PauseScreenProps {
  /** Absent while the game has no waves. */
  run?: Pick<HudRun, 'wave' | 'waveCount' | 'difficulty' | 'score' | 'kills'>
  multiplayer?: boolean
  weapons: InventoryScreenProps['weapons']
  mods: InventoryScreenProps['mods']
  /** Kills of each weapon, for the trophies. */
  trophies?: TrophiesScreenProps['weapons']
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  onResume: () => void
  /** Leave the run; its saved game stays to be resumed. */
  onQuit: () => void
  /** Give the run up for good, saved game included. Solo only. */
  onAbandon: () => void
  onChangeView: () => void
  onRestart: () => void
}

/**
 * Pause menu on the left of the run. Solo freezes the game, so the run is
 * blurred; in multiplayer it goes on and is only dimmed.
 */
export function PauseScreen({
  run,
  multiplayer = false,
  weapons,
  mods,
  trophies = [],
  settings,
  onSettingsChange,
  onResume,
  onQuit,
  onAbandon,
  onChangeView,
  onRestart,
}: PauseScreenProps) {
  // `null`, or the page or dialog opened from the menu.
  const touch = useIsTouch()
  const [open, setOpen] = useState<
    | 'inventory'
    | 'trophies'
    | 'controls'
    | 'settings'
    | 'quit'
    | 'abandon'
    | 'restart'
    | null
  >(null)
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
  if (open === 'trophies') {
    return <TrophiesScreen weapons={trophies} veil={veil} onBack={close} />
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

  const progress = run
    ? `Vague ${run.wave} sur ${run.waveCount}, ${run.difficulty}. Score ${formatNumber(run.score)}, ${formatNumber(run.kills)} éliminations.`
    : 'Revenir à la partie.'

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
          label: 'CHANGER DE VUE',
          brief: 'Première ou troisième personne.',
          onSelect: onChangeView,
        },
        {
          label: 'INVENTAIRE',
          brief: 'Vos armes et vos mods.',
          onSelect: () => setOpen('inventory'),
        },
        {
          label: 'TROPHÉES',
          brief: 'Une coupe à gagner par arme.',
          onSelect: () => setOpen('trophies'),
        },
        ...(touch
          ? []
          : [
              {
                label: 'COMMANDES',
                brief: 'Clavier et souris.',
                onSelect: () => setOpen('controls'),
              },
            ]),
        {
          label: 'PARAMÈTRES',
          brief: 'Audio, contrôles et affichage.',
          onSelect: () => setOpen('settings'),
        },
        // The run of a session belongs to all its players: it can only be left.
        ...(multiplayer
          ? []
          : [
              {
                label: 'RECOMMENCER',
                brief: 'Relancer la même carte depuis la première vague.',
                onSelect: () => setOpen('restart'),
              },
              {
                label: 'ABANDONNER',
                brief: 'Effacer la partie et revenir au menu.',
                onSelect: () => setOpen('abandon'),
              },
            ]),
        {
          label: 'QUITTER',
          brief: multiplayer
            ? 'Sortir de la session et revenir au menu.'
            : 'Revenir au menu, pour reprendre plus tard.',
          onSelect: () => setOpen('quit'),
        },
      ]}
    >
      {open === 'controls' && <ControlsSheet onClose={close} />}
      {open === 'restart' && (
        <ConfirmDialog
          title="RECOMMENCER ?"
          message="La progression de la partie sera perdue."
          confirmLabel="RECOMMENCER"
          onConfirm={onRestart}
          onCancel={close}
        />
      )}
      {open === 'abandon' && (
        <ConfirmDialog
          title="ABANDONNER ?"
          message="La partie sera effacée, impossible de la reprendre."
          confirmLabel="ABANDONNER"
          onConfirm={onAbandon}
          onCancel={close}
        />
      )}
      {open === 'quit' && (
        <ConfirmDialog
          title="QUITTER ?"
          message={
            multiplayer
              ? 'Vous allez sortir de la session.'
              : 'La partie reste enregistrée au début de la vague en cours.'
          }
          confirmLabel="QUITTER"
          onConfirm={onQuit}
          onCancel={close}
        />
      )}
    </EntryMenu>
  )
}
