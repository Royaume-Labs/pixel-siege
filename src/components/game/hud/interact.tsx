import type { HudInteract } from "@/types/hud"
import { Kbd } from "@/components/ui/kbd"
import { HudFrame } from "@/components/game/hud/frame"
import { cn } from "@/lib/cn"

export interface HudInteractPromptProps {
  interact: HudInteract
  className?: string
}

/** What the player can do here, centre bottom: the key, the act, the thing. */
export const HudInteractPrompt = ({ interact, className }: HudInteractPromptProps) => (
  <HudFrame className={cn("flex animate-rise-in items-center gap-10 px-12 py-8", className)} role="status">
    <Kbd>{interact.key}</Kbd>
    <span className="text-md text-text">{interact.label}</span>
    {interact.detail ? <span className="text-sm text-text-dim">{interact.detail}</span> : null}
  </HudFrame>
)
