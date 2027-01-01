import type { Figures } from "@/types/statistics"
import type { SkinRarity } from "@/types/shop"
import { ARMS } from "@/data/shop/arms"
import { SKILL_FAMILIES, SKILL_LEVELS, skillOf } from "@/data/skills"
import { formatNumber } from "@/lib/format"
import { ProgressBar } from "@/components/ui/progress-bar"
import { RarityIndicator } from "@/components/game/rarity-indicator"
import { WeaponIcon } from "@/components/game/weapon-icon"

export interface SkillsPanelProps {
  figures: Figures
}

/** The level a skill is written as: the colours of a rarity, so the bar and the name read at a glance. */
const RARITY_OF_LEVEL = (level: number): SkinRarity => (level >= 9 ? "legendary" : level >= 7 ? "epic" : level >= 5 ? "rare" : "common")

/** What the player is worth with each kind of weapon: a level out of ten by the kills made with it, and how far the next one is. */
export const SkillsPanel = ({ figures }: SkillsPanelProps) => {
  const skills = SKILL_FAMILIES.map((family) => ({ family, ...skillOf(figures.career.byFamily[family.id] ?? 0) })).sort((one, other) => other.kills - one.kills)
  const top = SKILL_LEVELS.length

  return (
    <div className="flex flex-col gap-16">
      <p className="text-md text-text-dim">
        Chaque élimination fait monter l'arme qui l'a faite : dix niveaux par type d'arme, le dernier à {formatNumber(SKILL_LEVELS[top - 1] ?? 0)} éliminations.
      </p>
      <ul className="flex flex-col gap-16">
        {skills.map(({ family, level, kills, next }) => {
          const arm = ARMS.find((entry) => entry.id === family.weapon)
          const rarity = RARITY_OF_LEVEL(level)
          return (
            <li key={family.id} className="px-block flex items-center gap-16 p-14 [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch">
              {arm ? <WeaponIcon model={arm.model} className="w-[calc(160*var(--ui-unit))] shrink-0" /> : null}
              <div className="flex min-w-0 flex-1 flex-col gap-8">
                <div className="flex items-center justify-between gap-12">
                  <span className="truncate text-md font-semibold text-text">{family.label}</span>
                  <RarityIndicator rarity={rarity} />
                </div>
                <ProgressBar
                  value={next === null ? 1 : kills}
                  max={next ?? 1}
                  tone="roy"
                  size="sm"
                  label={`Niveau ${level} sur ${top}`}
                  ariaLabel={`${family.label}, niveau ${level}`}
                >
                  <span className="font-mono text-xs text-text-dim tabular-nums">
                    {formatNumber(kills)}
                    {next === null ? "" : ` / ${formatNumber(next)}`}
                  </span>
                </ProgressBar>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
