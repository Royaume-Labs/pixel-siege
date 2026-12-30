/*
 * What comes next for the player, on the home: the reward of the next level
 * that opens one, its picture, its name, and the progress of the level that
 * leads to it. The quests are not built: when they are, their card takes this
 * place and this shape (a picture, a title, a sentence, a progress, a reward).
 */
import { KINGDOM_ARMS, armIcon } from "@/game/data/kingdom-arms"
import { LEVEL_UNLOCKS, type Standing } from "@/game/data/progression"
import { levelUpLines } from "@/ui/screens/level-up-wording"
import { formatNumber, toPercent } from "@/ui/screens/hud-format"
import { Panel } from "@/ui/components/panel"

/** The first level after `level` that opens something the game holds, and what it opens. */
export const nextUnlock = (level: number) => {
  const opened = LEVEL_UNLOCKS.find((row) => row.level > level && levelUpLines(row).length > 0)

  if (!opened) return null

  const lines = levelUpLines(opened)
  const weapon = opened.weapons[0]
  const known = weapon && KINGDOM_ARMS[weapon]

  return {
    level: opened.level,
    lines,
    // The picture of the reward: its weapon's vignette; a level that opens no weapon has none.
    picture: known ? armIcon(known.model) : undefined,
    name: known ? known.name : lines[0]!,
  }
}

export interface NextUnlockCardProps {
  standing: Standing
}

/** Top left of the home: « À venir », the next reward and the way to it. */
export const NextUnlockCard = ({ standing }: NextUnlockCardProps) => {
  const next = nextUnlock(standing.level)
  const rest = next?.lines.slice(1) ?? []

  return (
    <Panel as="aside" className="flex w-320 flex-col items-start gap-8 p-16" aria-label="À venir">
      <p className="ui-heading__kicker">À venir</p>
      {standing.ready || !next ? (
        <p className="ui-note" role="status">
          {standing.ready ? "Prestige prête : le dernier niveau est atteint." : "Plus rien à ouvrir : tout l’arsenal est à vous."}
        </p>
      ) : (
        <>
          {next.picture && <img className="image-render-pixelated h-96 w-full object-contain" src={next.picture} alt="" />}
          <h2 className="font-display text-[length:calc(var(--ui-unit)*30)] tracking-wider text-text uppercase">{next.name}</h2>
          <p className="text-ui-sm text-text-dim">
            Niveau {formatNumber(next.level)} : {next.lines[0]}
            {rest.length > 0 && ` · ${rest.join(" · ")}`}
          </p>
          <p
            className="flex w-full items-center gap-8 text-[length:calc(var(--ui-unit)*12)] text-text-dim"
            role="progressbar"
            aria-label={`Expérience du niveau ${formatNumber(standing.level)}`}
            aria-valuemin={0}
            aria-valuemax={standing.needed}
            aria-valuenow={Math.min(standing.into, standing.needed)}
          >
            <span className="border-white/18 bg-black/60 block h-[calc(var(--ui-unit)*4)] flex-1 border">
              <span className="block h-full bg-accent" style={{ width: `${toPercent(standing.into, standing.needed)}%` }} />
            </span>
            <span className="hud-figure">
              {formatNumber(standing.into)} / {formatNumber(standing.needed)} XP
            </span>
          </p>
        </>
      )}
    </Panel>
  )
}
