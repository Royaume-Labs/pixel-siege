import type { Settings } from "@/shared/types/settings"
import type { DifficultyDefinition } from "@/game/data/difficulties"
import type { HudRun } from "@/ui/screens/hud-types"
import { useState } from "react"
import { useBoostsLeft, BoostsScreen, type BoostsScreenProps } from "@/ui/screens/boosts-screen"
import { BoostChip } from "@/ui/components/boost-chip"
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
  /** The weapons carried and the slot in hand, for the inventory. */
  weapons: InventoryScreenProps["weapons"]
  mods: InventoryScreenProps["mods"]
  /** What the run carries and the level of the player, read by the inventory. */
  supplies?: InventoryScreenProps["supplies"]
  level?: InventoryScreenProps["level"]
  createShowcase?: InventoryScreenProps["createShowcase"]
  /** Kills of each weapon, for the trophies. */
  trophies?: TrophiesScreenProps["weapons"]
  bestiary?: readonly BestiaryEntry[]
  /** Zombie whose sheet the pause opens on. */
  focusZombie?: string
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  onResume: () => void
  /** Leave the run for the home; its saved game stays to be resumed. */
  onQuit: () => void
  onChangeView: () => void
  /** The boosts of XP, read on their page of the pause. */
  boosts?: BoostsScreenProps["boosts"]
  /** The difficulty the run may be raised to: the next one, among those the level of the player opens. Absent on the last one. */
  raise?: DifficultyDefinition
  /** Raises the difficulty of the run one step; the confirmation alone calls it. */
  onRaiseDifficulty?: () => void
}

/**
 * Pause menu on the left of the run. Solo freezes the game, so the run is
 * blurred; in multiplayer it goes on and is only dimmed.
 */
export const PauseScreen =
  ({ run, multiplayer = false, profile, weapons, mods, supplies, level, createShowcase, trophies = [], bestiary = [], focusZombie, settings, onSettingsChange, onResume, onQuit, onChangeView, boosts, raise, onRaiseDifficulty }: PauseScreenProps) => {
    // `null`, or the page or dialog opened from the menu.
    const touch = useIsTouch()
    const [open, setOpen] = useState<"inventory" | "trophies" | "bestiary" | "updates" | "settings" | "boosts" | "quit" | "raise" | null>(
      focusZombie ? "bestiary" : null,
    )
    const veil = multiplayer ? "dim" : "blur"
    const boostsLeft = useBoostsLeft(boosts)
    const close = () => setOpen(null)
    const topNav = (onHome?: () => void) => (
      <TopNav profile={profile} onHome={onHome} onSettings={() => setOpen("settings")} onUpdates={() => setOpen("updates")} />
    )

    useEscapeRelease(open ? undefined : onResume)

    if (open === "inventory") {
      return (
        <>
          {topNav(close)}
          <InventoryScreen weapons={weapons} mods={mods} supplies={supplies} level={level} createShowcase={createShowcase} veil={veil} onBack={close} />
        </>
      )
    }
    if (open === "boosts" && boosts) {
      return (
        <>
          {topNav(close)}
          <BoostsScreen boosts={boosts} veil={veil} onBack={close} />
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
              brief: "Vos armes et vos mods.",
              onSelect: () => setOpen("inventory"),
            },
            {
              label: "TROPHÉES",
              brief: "Vos éliminations par arme.",
              onSelect: () => setOpen("trophies"),
            },
            {
              label: "BESTIAIRE",
              brief: "Les zombies que vous avez rencontrés.",
              onSelect: () => setOpen("bestiary"),
            },
            // Elsewhere the camera has its key.
            ...(touch ? [{ label: "CHANGER DE VUE", brief: "Première ou troisième personne.", onSelect: onChangeView }] : []),
            // Alone, the difficulty only rises, one step: in a session it is the squad's size that sets it.
            ...(raise && onRaiseDifficulty && !multiplayer
              ? [
                  {
                    label: "AUGMENTER LA DIFFICULTÉ",
                    brief: `${run?.difficulty ?? ""} → ${raise.label}.`,
                    onSelect: () => setOpen("raise"),
                  },
                ]
              : []),
            // A run ends by a defeat or a victory only: it is left, never given up nor started over.
            {
              label: "QUITTER",
              brief: multiplayer ? "Sortir de la session et revenir au menu." : "Revenir au menu, pour reprendre plus tard.",
              onSelect: () => setOpen("quit"),
            },
          ]}
        >
          {open === "quit" && (
            <ConfirmDialog
              title="QUITTER ?"
              message={multiplayer ? "Vous pourrez revenir avec le même code." : "La partie reste enregistrée là où vous la laissez, à reprendre plus tard."}
              confirmLabel="QUITTER"
              onConfirm={onQuit}
              onCancel={close}
            />
          )}
          {open === "raise" && raise && (
            <ConfirmDialog
              title="AUGMENTER LA DIFFICULTÉ ?"
              message={`Les ennemis à venir seront ceux de la difficulté ${raise.label}. La difficulté ne pourra plus être baissée.`}
              confirmLabel="AUGMENTER"
              onConfirm={() => {
                onRaiseDifficulty?.()
                close()
              }}
              onCancel={close}
            />
          )}
        </EntryMenu>
        {topNav()}
        {boosts && <BoostChip boosts={boosts} left={boostsLeft} onOpen={() => setOpen("boosts")} />}
      </>
    )
  }
