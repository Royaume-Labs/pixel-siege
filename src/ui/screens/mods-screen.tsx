import type { HudMod, HudVote } from "@/shared/types/hud"
import { useEffect, useRef, type CSSProperties } from "react"
import { CardButton } from "@/ui/components/card-button"
import { Heading } from "@/ui/components/heading"
import { Screen } from "@/ui/components/screen"
import { formatNumber } from "@/ui/screens/hud-format"

export interface ModsScreenProps {
  mods: readonly HudMod[]
  /** The vote of the squad, `null` or absent when the player chooses alone. */
  vote?: HudVote | null
  multiplayer?: boolean
  onPick: (id: string) => void
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

/** What a mod gives and will give: its level on offer against the last one. */
const levelLine = (mod: HudMod) => {
  if (mod.level === undefined || !mod.levels) return mod.desc

  const gain = mod.level > 1 ? `Niveau ${mod.level - 1} → ${mod.level}` : `Niveau 1 sur ${mod.levels}`

  return (
    <>
      {mod.desc}
      <span className="bonus__level">{gain}</span>
    </>
  )
}

/**
 * Pick one mod between two waves, in the middle of the dimmed run. Solo freezes
 * the game, so the run is also blurred; in a session the squad votes and the
 * most voted mod goes to everybody.
 */
export const ModsScreen = ({ mods, vote, multiplayer = false, onPick }: ModsScreenProps) => {
  const gridRef = useRef<HTMLDivElement>(null)

  useEffect(() => (gridRef.current!.querySelector("button:not(:disabled)") as HTMLButtonElement | null)?.focus(), [vote?.voted])

  const waiting = vote?.voted
    ? vote.voters < vote.players
      ? `En attente de ${formatNumber(vote.players - vote.voters)} vote${vote.players - vote.voters > 1 ? "s" : ""} · ${Math.floor(vote.seconds / 60)}:${String(vote.seconds % 60).padStart(2, "0")}`
      : "La partie reprend…"
    : null

  return (
    <Screen
      label="Choix du mod"
      veil={multiplayer ? "dim" : "blur"}
      className="ui-screen--centered bonus"
      hints={[
        { keys: "Tab", label: "Naviguer" },
        { keys: "Entrée", label: vote ? "Voter" : "Choisir" },
      ]}
    >
      <Heading level={1} title="VAGUE TERMINÉE" subtitle={vote ? "Votez pour le bonus de toute l’escouade" : "Choisissez votre prochain bonus"} />
      <div className="ui-card-grid ui-card-grid--picks" ref={gridRef}>
        {mods.map((mod, index) => {
          const count = vote?.tally[index]
          const picked = vote?.voted === mod.id

          return (
            <CardButton
              key={mod.id}
              title={mod.name}
              description={
                <>
                  {mod.rarity && <span className="bonus__rarity">{mod.rarity.name}</span>}
                  {levelLine(mod)}
                  {count !== undefined && (
                    <span className="bonus__votes">
                      {formatNumber(count)} vote{count > 1 ? "s" : ""}
                    </span>
                  )}
                </>
              }
              style={{ borderTopColor: mod.rarity?.color ?? mod.col, ...tint(mod.rarity?.color ?? mod.col) }}
              aria-pressed={vote ? picked : undefined}
              disabled={vote ? !!vote.voted : undefined}
              onClick={() => onPick(mod.id)}
            />
          )
        })}
      </div>
      {waiting && (
        <p className="ui-note" role="status">
          {waiting}
        </p>
      )}
    </Screen>
  )
}
