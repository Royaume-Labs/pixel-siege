import type { Figures } from "@/types/statistics"
import { ARMS } from "@/data/shop/arms"
import { formatNumber, formatPercent, formatPlayTime } from "@/lib/format"
import { Kicker } from "@/components/ui/kicker"
import { FactList } from "@/components/ui/fact-list"
import { ProgressBar } from "@/components/ui/progress-bar"
import { StatTile } from "@/components/game/stat/tile"
import { WeaponIcon } from "@/components/game/weapon-icon"

export interface CareerPanelProps {
  figures: Figures
}

const TILES = (figures: Figures) =>
  [
    { label: "Éliminations", value: formatNumber(figures.career.kills), hint: `${formatNumber(figures.career.headshots)} à la tête`, tone: "siege" as const },
    {
      label: "Précision",
      value: formatPercent(figures.career.shotsFired > 0 ? figures.career.shotsHit / figures.career.shotsFired : 0),
      hint: "balles qui touchent",
    },
    { label: "Meilleure vague", value: formatNumber(figures.career.bestWave), hint: "sur 500", tone: "roy" as const },
    { label: "Meilleur score", value: formatNumber(figures.career.bestScore), hint: "en une partie" },
    { label: "Parties", value: formatNumber(figures.career.runs), hint: `${formatNumber(figures.career.completed)} chapitres terminés` },
    { label: "Temps de jeu", value: formatPlayTime(figures.career.minutes), hint: "depuis l'arrivée" },
    { label: "ROY gagnés", value: formatNumber(figures.career.royEarned), tone: "roy" as const },
    {
      label: "Morts",
      value: formatNumber(figures.career.deaths),
      hint: `${(figures.career.kills / Math.max(1, figures.career.deaths)).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} éliminations par mort`,
    },
  ] as const

/** What the player did since they came to the kingdom: the figures that count, then the detail, and the weapons that did it. */
export const CareerPanel = ({ figures }: CareerPanelProps) => {
  const { career } = figures
  const favourites = Object.entries(career.byWeapon)
    .filter(([, kills]) => kills > 0)
    .sort((one, other) => other[1] - one[1])
    .slice(0, 5)
  const most = favourites[0]?.[1] ?? 1
  const facts = [
    { label: "Tirs tirés", value: formatNumber(career.shotsFired) },
    { label: "Tirs au but", value: formatNumber(career.shotsHit) },
    { label: "Grenades lancées", value: formatNumber(career.grenades) },
    { label: "Distance parcourue", value: `${formatNumber(Math.round(career.metres / 1000))} km` },
    { label: "Caisses ouvertes", value: formatNumber(career.cratesOpened) },
    { label: "Éliminations par partie", value: (career.kills / Math.max(1, career.runs)).toLocaleString("fr-FR", { maximumFractionDigits: 1 }) },
  ]

  return (
    <div className="flex flex-col gap-20">
      <div className="grid grid-cols-4 gap-12">
        {TILES(figures).map((tile) => (
          <StatTile key={tile.label} {...tile} />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-24">
        <section className="flex flex-col gap-12">
          <Kicker tone="steel">Le détail</Kicker>
          <FactList facts={facts} columns={2} />
        </section>
        <section className="flex flex-col gap-12">
          <Kicker tone="siege">Armes favorites</Kicker>
          <ul className="flex flex-col gap-12">
            {favourites.map(([id, kills], at) => {
              const arm = ARMS.find((entry) => entry.id === id)
              if (!arm) return null
              return (
                <li key={id} className="flex flex-col gap-6">
                  <div className="flex items-center gap-12">
                    <span className="w-12 font-display text-lg leading-none text-text-faint tabular-nums">{at + 1}</span>
                    <span className="flex w-[calc(112*var(--ui-unit))] shrink-0 items-center justify-center">
                      <WeaponIcon model={arm.model} />
                    </span>
                    <span className="min-w-0 flex-1 truncate text-md text-text">{arm.name}</span>
                    <span className="font-mono text-base text-text tabular-nums">{formatNumber(kills)}</span>
                  </div>
                  <ProgressBar value={kills} max={most} tone="siege" size="sm" ariaLabel={arm.name} className="ml-24" />
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}
