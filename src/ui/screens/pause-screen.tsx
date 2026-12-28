import type { Settings } from "@/shared/types/settings"
import type { HudRun } from "@/ui/screens/hud-types"
import { useState } from "react"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { TopNav, type Profile } from "@/ui/components/top-nav"

import { useEscapeRelease } from "@/ui/hooks/use-escape"
import { useIsTouch } from "@/ui/hooks/use-touch-screen"
import { BestiaryScreen } from "@/ui/screens/bestiary-screen"
import type { BestiaryEntry } from "@/ui/screens/bestiary-types"
import { ChangelogScreen } from "@/ui/screens/changelog-screen"
import { EntryMenu } from "@/ui/screens/entry-menu"
import { formatNumber } from "@/ui/screens/hud-format"
import { InventoryScreen, type InventoryScreenProps } from "@/ui/screens/inventory-screen"
import { SettingsScreen } from "@/ui/screens/settings-screen"
import { TrophiesScreen, type TrophiesScreenProps } from "@/ui/screens/trophies-screen"

export interface PauseScreenProps {
  /** Absent while the game has no waves. */
  run?: Pick<HudRun, "wave" | "waveCount" | "difficulty" | "score" | "kills" | "ownKills">
  multiplayer?: boolean
  profile?: Profile
  weapons: InventoryScreenProps["weapons"]
  mods: InventoryScreenProps["mods"]
  /** Kills of each weapon, for the trophies. */
  trophies?: TrophiesScreenProps["weapons"]
  bestiary?: readonly BestiaryEntry[]
  /** Zombie whose sheet the pause opens on. */
  focusZombie?: string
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
  profile,
  weapons,
  mods,
  trophies = [],
  bestiary = [],
  focusZombie,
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
  const [open, setOpen] = useState<"inventory" | "trophies" | "bestiary" | "updates" | "settings" | "quit" | "abandon" | "restart" | null>(
    focusZombie ? "bestiary" : null,
  )
  const veil = multiplayer ? "dim" : "blur"
  const close = () => setOpen(null)
  const topNav = (onHome?: () => void) => (
    <TopNav profile={profile} onHome={onHome} onSettings={() => setOpen("settings")} onUpdates={() => setOpen("updates")} />
  )

  useEscapeRelease(open ? undefined : onResume)

  if (open === "inventory") {
    return (
      <>
        {topNav(close)}
        <InventoryScreen weapons={weapons} mods={mods} veil={veil} onTrophies={() => setOpen("trophies")} onBack={close} />
      </>
    )
  }
  if (open === "trophies") {
    return (
      <>
        {topNav(close)}
        <TrophiesScreen weapons={trophies} veil={veil} onBack={close} />
      </>
    )
  }
  if (open === "bestiary") {
    return (
      <>
        {topNav(close)}
        <BestiaryScreen zombies={bestiary} initialId={focusZombie} veil={veil} onBack={close} />
      </>
    )
  }
  if (open === "updates") {
    return (
      <>
        {topNav(close)}
        <ChangelogScreen veil={veil} onBack={close} />
      </>
    )
  }
  if (open === "settings") {
    return (
      <>
        {topNav(close)}
        <SettingsScreen settings={settings} onChange={onSettingsChange} veil={veil} onBack={close} />
      </>
    )
  }

  const progress = run
    ? `Vague ${run.wave} sur ${run.waveCount}, ${run.difficulty}. Score ${formatNumber(run.score)}, ${formatNumber(multiplayer ? run.ownKills : run.kills)} éliminations${
        multiplayer ? ` (${formatNumber(run.kills)} pour l’escouade)` : ""
      }.`
    : "Revenir à la partie."

  return (
    <>
      <EntryMenu
        label="Pause"
        title="PAUSE"
        subtitle={multiplayer ? "La partie continue" : "Partie en pause"}
        veil={veil}
        hints={[{ keys: "Échap", label: "Reprendre" }]}
        entries={[
          { label: "REPRENDRE", brief: progress, onSelect: onResume },
          {
            label: "INVENTAIRE",
            brief: "Vos armes, vos mods et vos trophées.",
            onSelect: () => setOpen("inventory"),
          },
          {
            label: "BESTIAIRE",
            brief: "Les zombies que vous avez rencontrés.",
            onSelect: () => setOpen("bestiary"),
          },
          // Elsewhere the camera has its key.
          ...(touch ? [{ label: "CHANGER DE VUE", brief: "Première ou troisième personne.", onSelect: onChangeView }] : []),
          // The run of a session belongs to all its players: it can only be left.
          ...(multiplayer
            ? []
            : [
                {
                  label: "RECOMMENCER",
                  brief: "Relancer la même carte depuis la première vague.",
                  onSelect: () => setOpen("restart"),
                },
                {
                  label: "ABANDONNER",
                  brief: "Effacer la partie et revenir au menu.",
                  onSelect: () => setOpen("abandon"),
                },
              ]),
          {
            label: "QUITTER",
            brief: multiplayer ? "Sortir de la session et revenir au menu." : "Revenir au menu, pour reprendre plus tard.",
            onSelect: () => setOpen("quit"),
          },
        ]}
      >
        {open === "restart" && (
          <ConfirmDialog
            title="RECOMMENCER ?"
            message="La progression de la partie sera perdue."
            confirmLabel="RECOMMENCER"
            onConfirm={onRestart}
            onCancel={close}
          />
        )}
        {open === "abandon" && (
          <ConfirmDialog
            title="ABANDONNER ?"
            message="La partie sera effacée, impossible de la reprendre."
            confirmLabel="ABANDONNER"
            onConfirm={onAbandon}
            onCancel={close}
          />
        )}
        {open === "quit" && (
          <ConfirmDialog
            title="QUITTER ?"
            message={multiplayer ? "Vous pourrez revenir avec le même code." : "La partie reste enregistrée là où vous la laissez, à reprendre plus tard."}
            confirmLabel="QUITTER"
            onConfirm={onQuit}
            onCancel={close}
          />
        )}
      </EntryMenu>
      {topNav()}
    </>
  )
}
