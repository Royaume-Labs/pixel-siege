import type { DiscoveredZombie } from "@/types/bestiary"
import { RoyIcon } from "@/components/game/roy-icon"
import { StatGauge } from "@/components/game/stat/gauge"
import { BulletList } from "@/components/ui/bullet-list"
import { Divider } from "@/components/ui/divider"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { toneStyle } from "@/components/ui/tone"
import { formatNumber } from "@/lib/format"
import { cn } from "@/lib/cn"

export interface ZombieSheetProps {
  zombie: DiscoveredZombie
  className?: string
}

const DIVIDER = "mr-8 ml-8"

/** The dossier of a zombie the player met: what it is, how it fights, how it dies. */
export const ZombieSheet = ({ zombie, className }: ZombieSheetProps) => (
  <div className={cn("flex h-full min-h-0 flex-col", className)} style={toneStyle(zombie.tone)}>
    <div className="flex shrink-0 flex-col gap-10 px-20 pt-16 pb-12">
      <p className="flex items-center gap-6 font-pixel text-2xs leading-none tracking-[var(--track-wide)] text-(--tone) uppercase">
        <span aria-hidden className="size-[calc(6*var(--ui-unit))] bg-current" />
        {zombie.category} · {zombie.rarity}
      </p>
      <h2 className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{zombie.name}</h2>
      <p className="flex items-center gap-8 font-mono text-xs text-text-dim tabular-nums">
        <PixelIcon name="skull" className="text-(--tone)" />
        {formatNumber(zombie.kills)} éliminé{zombie.kills > 1 ? "s" : ""}
      </p>
    </div>
    <div className="scroll-quiet flex min-h-0 flex-col gap-20 overflow-y-auto px-20 pb-20">
      <p className="text-md leading-relaxed text-pretty text-text">{zombie.description}</p>

      <section className="flex flex-col gap-14">
        <Divider label="Combat" className={DIVIDER} />
        {zombie.stats.map((stat) => (
          <StatGauge key={stat.label} label={stat.label} value={stat.value} share={stat.gauge ? stat.share : null} tone={zombie.tone} />
        ))}
      </section>

      <section className="flex flex-col gap-12">
        <Divider label="Butin" className={DIVIDER} />
        <p className="flex items-center gap-8 text-md text-text">
          <RoyIcon />
          <span className="font-mono tabular-nums">
            {formatNumber(zombie.loot.min)} à {formatNumber(zombie.loot.max)}
          </span>
          ROY à la fin de la vague
        </p>
        <p className="flex items-center gap-8 text-md text-text">
          <PixelIcon name="trophy" className="text-roy" />
          <span className="font-mono tabular-nums">{formatNumber(zombie.score)}</span>
          points par élimination
        </p>
      </section>

      <section className="flex flex-col gap-12">
        <Divider label="Attaques" className={DIVIDER} />
        {zombie.attacks.map((attack) => (
          <div key={attack.name} className="flex flex-col gap-4">
            <span className="font-semibold text-text">{attack.name}</span>
            <span className="font-mono text-xs text-text-dim">{attack.details}</span>
            <p className="text-sm leading-relaxed text-pretty text-text-dim">{attack.description}</p>
          </div>
        ))}
      </section>

      <BulletList title="Capacités" items={zombie.abilities} tone={zombie.tone} />
      <BulletList title="Faiblesses" items={zombie.weaknesses} tone="success" />
      <BulletList title="Résistances" items={zombie.resistances} tone="danger" />
      <BulletList title="Comportement" items={[zombie.behaviour]} />
      <BulletList title="Apparition" items={[zombie.spawn]} />
    </div>
  </div>
)
