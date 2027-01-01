import { HUD_PRESET_ORDER, HUD_PRESETS, HUD_ZONE_LABELS } from "@/data/hud"
import { flagOf } from "@/data/settings"
import { usePause } from "@/app/providers/pause-provider"
import { usePlayer } from "@/app/providers/player-provider"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/cn"
import type { HudPlaced, HudZone } from "@/types/hud"

const ZONES = Object.keys(HUD_ZONE_LABELS) as HudZone[]
const WHOLE: HudPlaced = { x: 0, y: 0, scale: 1, bare: false, hidden: false }
const CHIP =
  "px-block h-28 cursor-pointer px-10 font-mono text-xs text-text-dim px-focus transition-colors px-notch [--px-fill:var(--color-bg)] [--px-line:var(--color-line)] hover:[--px-line:var(--color-steel)] aria-pressed:text-text aria-pressed:[--px-line:var(--color-siege)]"
const ROW = "flex flex-wrap items-center gap-x-12 gap-y-8"

/** The tools to arrange the HUD, laid as a dock: the disposition and its zones on a line, the plates of every block and the zone under the hand on the other, and the way back. The zone under the hand is the pause's. */
export const HudLayoutTools = () => {
  const player = usePlayer()
  const { zone: selected, selectZone } = usePause()
  const placed = selected ? player.hudLayout[selected] : undefined
  const patch = (change: Partial<HudPlaced>) => selected && player.placeHud(selected, { ...WHOLE, ...placed, ...change })
  const moved = Object.keys(player.hudLayout).length
  const plated = flagOf(player.settings, "hud.plates")
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-16">
      <div className={ROW}>
        <span role="group" aria-label="Disposition" className="flex flex-wrap items-center gap-8">
          {HUD_PRESET_ORDER.map((id) => (
            <button
              key={id}
              type="button"
              title={HUD_PRESETS[id].line}
              aria-pressed={player.settings["hud.preset"] === id}
              onClick={() => player.chooseHud(id)}
              className={CHIP}
            >
              {HUD_PRESETS[id].label}
            </button>
          ))}
        </span>
        <span aria-hidden className="h-28 w-0 self-center border-l-2 border-line" />
        <span role="group" aria-label="Zones" className="flex flex-wrap items-center gap-6">
          {ZONES.map((zone) => (
            <button
              key={zone}
              type="button"
              onClick={() => selectZone(zone)}
              aria-pressed={selected === zone}
              className={cn(CHIP, player.hudLayout[zone]?.hidden && "line-through opacity-50")}
            >
              {HUD_ZONE_LABELS[zone]}
            </button>
          ))}
        </span>
      </div>
      <div className={ROW}>
        <Switch checked={plated} onCheckedChange={(on) => player.setSetting("hud.plates", on)} label="Fond de tous les blocs" />
        <span aria-hidden className="h-28 w-0 border-l-2 border-line" />
        {selected ? (
          <>
            <Slider
              value={Math.round((placed?.scale ?? 1) * 100)}
              onChange={(value) => patch({ scale: value / 100 })}
              min={50}
              max={200}
              step={10}
              format={(value) => `${value} %`}
              label={`Taille · ${HUD_ZONE_LABELS[selected]}`}
              className="w-[calc(360*var(--ui-unit))]"
            />
            <Switch checked={!placed?.bare} disabled={!plated} onCheckedChange={(on) => patch({ bare: !on })} label="Fond de ce bloc" />
            <Switch checked={placed?.hidden ?? false} onCheckedChange={(hidden) => patch({ hidden })} label="Masqué" />
            <Button size="sm" variant="secondary" icon="rotate" onClick={() => player.placeHud(selected, null)}>
              Où l'interface le met
            </Button>
          </>
        ) : (
          <p className="text-xs text-text-faint">Touchez un bloc de la scène pour le choisir, tirez-le pour le déplacer.</p>
        )}
        <span className="ml-auto flex items-center gap-12">
          <span className="text-2xs text-text-faint">
            {moved === 0 ? "Aucune zone déplacée." : `${moved} zone${moved > 1 ? "s" : ""} déplacée${moved > 1 ? "s" : ""}.`}
          </span>
          <Button size="sm" variant="ghost" icon="rotate" disabled={moved === 0} onClick={() => player.resetHud()}>
            Tout remettre en place
          </Button>
        </span>
      </div>
    </div>
  )
}
