import type { ComponentType, ReactElement } from "react"
import { Menu as BaseMenu } from "@base-ui/react/menu"
import { PixelIcon } from "@/components/icons/pixel-icon"
import { type MenuLine } from "@/components/ui/menu-entry"
import { cn } from "@/lib/cn"

export const MENU_POPUP =
  "px-block px-notch px-texture-dither max-h-480 min-w-240 overflow-y-auto p-12 [--px-fill:var(--color-plate-strong)] [--px-line:var(--color-steel)] [--px-shadow:var(--px-lift)] transition-[opacity,translate] duration-[var(--duration-fast)] data-starting-style:translate-y-[-6px] data-starting-style:opacity-0 data-ending-style:opacity-0"

export const MENU_POSITIONER = "z-[var(--z-dialog)] outline-none"

type ItemComponent = ComponentType<Record<string, unknown>>

/** The lines of a menu, whoever opens it: a dropdown or the button of the pointer. */
export const MenuLines = ({ lines, Item }: { lines: readonly MenuLine[]; Item: ItemComponent }) => (
  <>
    {lines.map((line, index) => {
      if (line.type === "separator") return <div key={index} role="separator" className="my-8 h-2 bg-line" />
      if (line.type === "label")
        return (
          <div key={index} className="px-14 py-8 font-pixel text-2xs tracking-[var(--track)] text-text-faint uppercase">
            {line.label}
          </div>
        )
      const { entry } = line
      return (
        <Item
          key={entry.id}
          onClick={entry.onSelect}
          disabled={entry.disabled}
          className={cn(
            "group/item flex min-h-40 cursor-default items-start gap-12 px-14 py-8 text-md outline-none data-disabled:text-text-faint",
            entry.danger ? "text-danger data-highlighted:bg-danger-soft" : "text-text-dim data-highlighted:bg-bg-hover data-highlighted:text-text",
          )}
        >
          <span aria-hidden className="h-full w-[3px] scale-y-0 bg-current transition-transform group-data-highlighted/item:scale-y-100" />
          {entry.icon ? <PixelIcon name={entry.icon} className="mt-4 opacity-70 group-data-highlighted/item:opacity-100" /> : null}
          <span className="flex min-w-0 flex-1 flex-col gap-4">
            <span className="truncate">{entry.label}</span>
            {entry.description ? <span className="truncate text-xs text-text-faint">{entry.description}</span> : null}
          </span>
          {entry.shortcut ? <span className="font-mono text-xs text-text-faint">{entry.shortcut}</span> : null}
        </Item>
      )
    })}
  </>
)

export interface MenuProps {
  trigger: ReactElement
  lines: readonly MenuLine[]
  side?: "top" | "bottom" | "left" | "right"
  align?: "start" | "center" | "end"
  modal?: boolean
  className?: string
}

/** A list of actions that drops under its trigger. */
export const Menu = ({ trigger, lines, side = "bottom", align = "start", modal = false, className }: MenuProps) => (
  <BaseMenu.Root modal={modal}>
    <BaseMenu.Trigger render={trigger} />
    <BaseMenu.Portal>
      <BaseMenu.Positioner side={side} sideOffset={6} align={align} className={MENU_POSITIONER}>
        <BaseMenu.Popup className={cn(MENU_POPUP, className)}>
          <MenuLines lines={lines} Item={BaseMenu.Item as unknown as ItemComponent} />
        </BaseMenu.Popup>
      </BaseMenu.Positioner>
    </BaseMenu.Portal>
  </BaseMenu.Root>
)
