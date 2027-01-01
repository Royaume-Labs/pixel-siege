import { Dialog } from "@/components/ui/dialog"
import { HUD_PRESET_ORDER, HUD_PRESETS, HUD_ZONE_LABELS } from "@/data/hud"
import { usePlayer } from "@/app/providers/player-provider"
import { cn } from "@/lib/cn"

export interface HudPresetDialogProps {
  open: boolean
  onClose: () => void
}

/** One disposition as it is offered: its name, what it keeps, and the scene sketched with its blocks. */
const Sketch = ({ zones }: { zones: readonly string[] }) => (
  <span className="px-block relative block aspect-video w-full [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch" aria-hidden>
    {zones.map((zone) => (
      <span key={zone} className={cn("absolute bg-steel/70", AT[zone] ?? "hidden")} />
    ))}
  </span>
)

const AT: Readonly<Record<string, string>> = {
  wave: "top-[8%] left-[4%] h-[18%] w-[18%]",
  compass: "top-[4%] left-[38%] h-[8%] w-[24%]",
  boss: "top-[15%] left-[38%] h-[6%] w-[24%]",
  boost: "top-[12%] right-[4%] h-[8%] w-[14%] bg-roy/70",
  players: "top-[34%] left-[4%] h-[24%] w-[20%]",
  vitals: "bottom-[8%] left-[4%] h-[14%] w-[24%]",
  supplies: "bottom-[26%] right-[4%] h-[8%] w-[20%]",
  weapons: "bottom-[8%] right-[4%] h-[14%] w-[24%]",
  zone: "bottom-[26%] left-[4%] h-[2%] w-[12%]",
  fps: "top-[8%] right-[4%] h-[2%] w-[8%]",
}

/** The question of the first launch: how the player wants their HUD, three dispositions to take as they are, and the word that all can be moved afterwards. */
export const HudPresetDialog = ({ open, onClose }: HudPresetDialogProps) => {
  const player = usePlayer()
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose()
      }}
      title="Comment voulez-vous votre interface ?"
      description="Trois dispositions du HUD en jeu, telles quelles. Chaque bloc pourra ensuite être déplacé, redimensionné, masqué ou dénudé de son fond, dans la maquette du HUD."
      size="xl"
      dismissible={false}
      initialFocus={false}
    >
      <div className="grid grid-cols-3 gap-16">
        {HUD_PRESET_ORDER.map((id) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              player.chooseHud(id)
              onClose()
            }}
            className="px-block flex cursor-pointer flex-col gap-10 p-12 text-left px-focus transition-colors [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] px-notch hover:[--px-fill:var(--color-bg-overlay)] hover:[--px-line:var(--color-siege)]"
          >
            <Sketch zones={HUD_PRESETS[id].zones} />
            <span className="font-display text-2xl leading-none tracking-[var(--track-tight)] text-text uppercase">{HUD_PRESETS[id].label}</span>
            <span className="text-sm leading-relaxed text-text-dim">{HUD_PRESETS[id].line}</span>
            <span className="font-mono text-2xs text-text-faint">{HUD_PRESETS[id].zones.map((zone) => HUD_ZONE_LABELS[zone]).join(" · ")}</span>
          </button>
        ))}
      </div>
    </Dialog>
  )
}
