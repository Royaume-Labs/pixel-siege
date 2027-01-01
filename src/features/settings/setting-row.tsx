import { useId, useState, type ReactNode } from "react"
import { usePlayer } from "@/app/providers/player-provider"
import type { Setting, SettingValue } from "@/types/settings"
import { choiceOf, figureOf, flagOf, keysOf } from "@/data/settings"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Select } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/toast-provider"
import { setFullscreen } from "@/lib/fullscreen"
import { KeyCapture } from "@/features/settings/key-capture"

const ROW = "grid grid-cols-[minmax(0,1fr)_calc(300*var(--ui-unit))] items-center gap-24 px-20 py-12"

/** What a toggle does to the browser as it is set, besides being written; refused, the setting goes back to what it was. It comes from a click, which the browser demands before it gives its whole screen. */
const NOW: Readonly<Record<string, (on: boolean) => Promise<void>>> = { "display.fullscreen": setFullscreen }

/** The name of a choice, with the colour it stands for when it has one. */
const named = (label: string, swatch?: string): ReactNode => (
  <span className="flex items-center gap-8">
    {swatch ? (
      <span
        aria-hidden
        className="px-block size-14 shrink-0 [--px-fill:var(--swatch)] [--px-line:var(--color-steel)] px-notch"
        style={{ "--swatch": swatch } as React.CSSProperties}
      />
    ) : null}
    {label}
  </span>
)

/** One setting: its name and what it means on the left, what sets it on the right. */
export const SettingRow = ({ setting }: { setting: Setting }) => {
  const player = usePlayer()
  const { toast } = useToast()
  const [asking, setAsking] = useState(false)
  const name = useId()
  const write = (value: SettingValue) => player.setSetting(setting.id, value)

  return (
    <li className={ROW}>
      <div className="flex min-w-0 flex-col gap-4">
        <span id={name} className="text-md font-semibold text-text">
          {setting.label}
        </span>
        {setting.hint ? <span className="text-xs leading-relaxed text-text-faint">{setting.hint}</span> : null}
      </div>
      <div className="flex min-w-0 justify-end">
        {setting.kind === "toggle" ? (
          <Switch
            checked={flagOf(player.settings, setting.id)}
            onCheckedChange={(next) => {
              write(next)
              void NOW[setting.id]?.(next).catch(() => write(!next))
            }}
            labelledBy={name}
          />
        ) : setting.kind === "range" ? (
          <Slider
            value={figureOf(player.settings, setting.id)}
            onChange={write}
            min={setting.min}
            max={setting.max}
            step={setting.step}
            format={setting.format}
            labelledBy={name}
            className="w-full"
          />
        ) : setting.kind === "choice" ? (
          <Select
            value={choiceOf(player.settings, setting.id)}
            onChange={write}
            options={setting.options.map((option) => ({ value: option.value, label: named(option.label, option.swatch) }))}
            labelledBy={name}
          />
        ) : setting.kind === "keys" ? (
          <KeyCapture keys={keysOf(player.settings, setting.id)} onChange={write} label={setting.label} />
        ) : (
          <>
            <Button variant="danger" size="sm" icon="warning" onClick={() => setAsking(true)}>
              Effacer
            </Button>
            <ConfirmDialog
              open={asking}
              title="Effacer la progression ?"
              message={setting.hint}
              confirmLabel="Tout effacer"
              tone="danger"
              onConfirm={() => {
                player.resetProgress()
                setAsking(false)
                toast({ kicker: "Paramètres", title: "Progression effacée", tone: "danger", icon: "warning" })
              }}
              onClose={() => setAsking(false)}
            />
          </>
        )}
      </div>
    </li>
  )
}
