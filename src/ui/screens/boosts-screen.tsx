import { useState } from "react"
import { BOOSTS, type BoostId } from "@/game/data/boosts"
import { Button } from "@/ui/components/button"
import { ConfirmDialog } from "@/ui/components/confirm-dialog"
import { PageScreen } from "@/ui/components/page-screen"
import { Panel } from "@/ui/components/panel"
import { RoyIcon } from "@/ui/components/roy-icon"
import type { ScreenVeil } from "@/ui/components/screen"
import { useBoostCountdown } from "@/ui/hooks/use-boost-countdown"
import type { useBoosts } from "@/ui/hooks/use-boosts"
import { formatNumber } from "@/ui/screens/hud-format"
import { boostActiveLine, formatBoostCountdown } from "@/ui/screens/boost-wording"

export type Boosts = ReturnType<typeof useBoosts>

export interface BoostsScreenProps {
  boosts: Boosts
  veil?: ScreenVeil
  onBack: () => void
}

/** The boosts, from the shortest to the longest, by their name and what they do in the game. */
const WORDS: Readonly<
  Record<
    BoostId,
    {
      name: string
      does: string
    }
  >
> = {
  "xp-30": { name: "Boost d’XP 30 minutes", does: "Double l’XP pendant 30 minutes" },
  "xp-60": { name: "Boost d’XP 1 heure", does: "Double l’XP pendant 1 heure" },
  "xp-180": { name: "Boost d’XP 3 heures", does: "Double l’XP pendant 3 heures" },
}
const ORDER: readonly BoostId[] = ["xp-30", "xp-60", "xp-180"]

/** The seconds left to the boost running of a screen, counted down; the stock is read again when it is over. `undefined` without boosts. */
export const useBoostsLeft = (boosts: Boosts | undefined) => useBoostCountdown(boosts?.running?.id ?? null, boosts?.running?.endsAt ?? null, boosts?.refresh)

/**
 * The boosts of XP held: one line by boost, its name, what it does, its
 * stock, and the way to start it or, at zero, to buy it for ROY. Nothing is
 * drawn for a boost but its name. Everything shown is the server's count.
 */
export function BoostsScreen({ boosts, veil, onBack }: BoostsScreenProps) {
  const { stock, running, prices, buying, starting, error, startError, buy, start } = boosts
  const left = useBoostsLeft(boosts)
  const [asked, setAsked] = useState<BoostId | null>(null)

  return (
    <PageScreen title="BOOSTS D’XP" subtitle="Doublez l’XP de vos parties" veil={veil} onBack={onBack}>
      <p className="ui-note" role="status">
        {running ? `Boost actif : ${WORDS[running.id].name} · ${formatBoostCountdown(left ?? 0)}` : "Aucun boost actif."}
      </p>
      {ORDER.map((id) => {
        const held = stock?.get(id) ?? 0
        const active = running?.id === id
        const price = prices?.[id]

        return (
          <Panel key={id} className="ui-tile boost-row">
            <span className="ui-card__title">{WORDS[id].name}</span>
            <span className="ui-card__description">
              {WORDS[id].does} · En réserve : {formatNumber(held)}
              {active && ` · ${boostActiveLine(id, left ?? 0)}`}
              {running && !active && held > 0 && " · Un boost tourne déjà"}
            </span>
            <span className="boost-row__actions">
              {held > 0 ? (
                <Button variant="primary" disabled={active || !!running || starting} onClick={() => void start(id)}>
                  {active ? "EN COURS" : "ACTIVER"}
                </Button>
              ) : (
                <Button disabled={buying || price === undefined} onClick={() => setAsked(id)}>
                  ACHETER · {price === undefined ? "…" : formatNumber(price)} <RoyIcon />
                </Button>
              )}
            </span>
          </Panel>
        )
      })}
      {(error || startError) && (
        <p className="ui-note" role="alert">
          {error || startError}
        </p>
      )}
      <p className="ui-note">La durée d’un boost se compte en temps réel.</p>
      {asked && (
        <ConfirmDialog
          title="ACHETER ?"
          message={`${WORDS[asked].name} pour ${formatNumber(prices?.[asked] ?? 0)} ROY.`}
          confirmLabel="ACHETER"
          onConfirm={() => {
            const id = asked
            setAsked(null)
            void buy(id)
          }}
          onCancel={() => setAsked(null)}
        />
      )}
    </PageScreen>
  )
}
