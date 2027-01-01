import { useState } from "react"
import { IconButton } from "@/components/ui/icon-button"
import { Panel } from "@/components/ui/panel"
import { HudLayoutTools } from "@/features/hud/layout-tools"

export interface HudDockProps {
  /** The player is done arranging: the dock goes and the pause comes back. */
  onDone: () => void
}

/**
 * The tools to arrange the HUD, as a dock along the bottom of the scene: they stand over the clear scene, the blocks under the hand.
 * The dock can fold to its handle, for the blocks it covers along the bottom edge to be taken.
 */
export const HudDock = ({ onDone }: HudDockProps) => {
  const [folded, setFolded] = useState(false)
  if (folded) {
    return (
      <span className="absolute bottom-24 left-1/2 -translate-x-1/2">
        <IconButton icon="gear" label="Ouvrir les outils du HUD" onClick={() => setFolded(false)} />
      </span>
    )
  }
  return (
    <Panel variant="plate" lift texture="dither" padding="md" className="flex items-start gap-16">
      <HudLayoutTools />
      <span className="flex flex-col gap-8">
        <IconButton icon="close" label="Finir le déplacement" size="sm" onClick={onDone} />
        <IconButton icon="minus" label="Replier les outils" size="sm" onClick={() => setFolded(true)} />
      </span>
    </Panel>
  )
}
