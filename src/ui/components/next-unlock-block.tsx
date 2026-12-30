/*
 * What comes next for the player when the quests hold nothing to show: the
 * reward of the next level that opens one, in the shape of a quest's line.
 */
import { KINGDOM_ARMS, armIcon } from "@/game/data/kingdom-arms"
import { LEVEL_UNLOCKS, type Standing } from "@/game/data/progression"
import { levelUpLines } from "@/ui/screens/level-up-wording"
import { XpLine } from "@/ui/components/xp-line"
import { formatNumber } from "@/ui/screens/hud-format"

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

export interface NextUnlockBlockProps {
  standing: Standing
}

/** One line, as a quest's: the reward, the way to it, and the progress of the level that leads to it. */
export const NextUnlockBlock = ({ standing }: NextUnlockBlockProps) => {
  const next = nextUnlock(standing.level)

  return (
    <li className="flex flex-col gap-4 border-l-2 border-accent pl-8" aria-label="À venir">
      {standing.ready || !next ? (
        <p className="m-0 text-ui text-text-dim">
          {standing.ready ? "Prestige prête : le dernier niveau est atteint." : "Plus rien à ouvrir : tout l’arsenal est à vous."}
        </p>
      ) : (
        <>
          <p className="m-0 flex items-center gap-8 text-ui text-text">
            {next.picture && <img className="image-render-pixelated h-16 w-48 object-contain" src={next.picture} alt="" />}
            <span>
              <b>{next.name}</b>
              <span className="text-text-dim">
                {" "}
                — niveau {formatNumber(next.level)} : {next.lines.join(" · ")}
              </span>
            </span>
          </p>
          <div className="flex w-full items-center gap-8 text-ui-sm text-text-dim">
            <XpLine standing={standing} />
            <span className="hud-figure whitespace-nowrap">
              {formatNumber(standing.into)} / {formatNumber(standing.needed)} XP
            </span>
          </div>
        </>
      )}
    </li>
  )
}
