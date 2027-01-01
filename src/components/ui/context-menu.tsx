import type { ComponentType, ReactElement } from "react"
import { ContextMenu as BaseContextMenu } from "@base-ui/react/context-menu"
import { MENU_POPUP, MENU_POSITIONER, MenuLines } from "@/components/ui/menu"
import { type MenuLine } from "@/components/ui/menu-entry"
import { cn } from "@/lib/cn"

export interface ContextMenuProps {
  children: ReactElement
  lines: readonly MenuLine[]
  className?: string
}

/** The lines of a menu under the right button of the pointer, over what it rests on. */
export const ContextMenu = ({ children, lines, className }: ContextMenuProps) => (
  <BaseContextMenu.Root>
    <BaseContextMenu.Trigger render={children} />
    <BaseContextMenu.Portal>
      <BaseContextMenu.Positioner sideOffset={4} className={MENU_POSITIONER}>
        <BaseContextMenu.Popup className={cn(MENU_POPUP, className)}>
          <MenuLines lines={lines} Item={BaseContextMenu.Item as unknown as ComponentType<Record<string, unknown>>} />
        </BaseContextMenu.Popup>
      </BaseContextMenu.Positioner>
    </BaseContextMenu.Portal>
  </BaseContextMenu.Root>
)
