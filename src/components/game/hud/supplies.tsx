import { formatNumber } from "@/lib/format"
import { Kbd } from "@/components/ui/kbd"
import { PixelIcon, type IconName } from "@/components/icons/pixel-icon"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudSuppliesProps {
  grenade: number
  medkit: number
  grenadeKey?: string
  medkitKey?: string
  className?: string
}

const Slot = ({ icon, label, count, name }: { icon: IconName; label: string; count: number; name: string }) => (
  <HudFrame className={cn("flex h-44 items-center gap-8 px-10", count === 0 && "opacity-60")} aria-label={`${label} : ${count}`}>
    <Kbd>{name}</Kbd>
    <PixelIcon name={icon} className="text-text-dim" />
    <span className={cn("font-display text-2xl leading-none tabular-nums", count === 0 ? "text-text-faint" : "text-text")}>{formatNumber(count)}</span>
  </HudFrame>
)

/** What the player carries besides their weapons: the grenades and the medkits, each with the key that uses it. */
export const HudSupplies = ({ grenade, medkit, grenadeKey = "A", medkitKey = "X", className }: HudSuppliesProps) => (
  <div className={cn("flex items-center gap-8", className)}>
    <Slot icon="bomb" label="Grenades" count={grenade} name={grenadeKey} />
    <Slot icon="medkit" label="Medikits" count={medkit} name={medkitKey} />
  </div>
)
