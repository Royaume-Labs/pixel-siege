/*
 * The player's card on the navigation: who, which level, how much ROY, and
 * how far into the level, each in its place — the portrait, a column of a
 * fixed width for the name, the experience and the figures — so that the
 * card keeps one height and reads in one glance. On a phone the column is
 * hidden (`phone.css`).
 */
import { RoyIcon } from "@/ui/components/roy-icon"
import { XpLine } from "@/ui/components/xp-line"
import type { Standing } from "@/game/data/progression"
import { formatNumber } from "@/ui/screens/hud-format"

export interface PlayerCardProps {
  name: string
  avatarUrl: string
  /** ROY balance, `null` when unknown. */
  roy: number | null
  /** Where the player stands, as the server says it; absent for a player not signed in. */
  standing?: Standing
}

export const PlayerCard = ({ name, avatarUrl, roy, standing }: PlayerCardProps) => (
  <div className="top-nav__profile bg-white/3 flex h-40 items-center gap-8 border border-line py-3 pr-12 pl-4">
    <img className="h-32 w-32 border border-line-strong object-cover" src={avatarUrl} alt="" />
    <div className="flex w-200 flex-col gap-4 leading-[1.15]">
      <p className="m-0 truncate text-[length:calc(var(--ui-unit)*13)] tracking-[var(--track)] text-text uppercase">{name}</p>
      {standing && <XpLine standing={standing} />}
      <p className="m-0 flex items-center justify-between text-[length:calc(var(--ui-unit)*11)] whitespace-nowrap">
        {roy !== null ? (
          <span className="flex items-center gap-4 font-mono text-accent">
            <RoyIcon />
            {formatNumber(roy)} ROY
          </span>
        ) : (
          <span />
        )}
        {standing && <span className="text-text-dim">Niveau {formatNumber(standing.level)}</span>}
      </p>
    </div>
  </div>
)
