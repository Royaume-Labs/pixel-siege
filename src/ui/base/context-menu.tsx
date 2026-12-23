import { ContextMenu } from '@base-ui/react/context-menu'

export interface BaseContextMenuProps {
  trigger: string
  items: string[]
}

export function BaseContextMenu({ trigger, items }: BaseContextMenuProps) {
  return (
    <ContextMenu.Root>
      <ContextMenu.Trigger className="bui-dropzone ui-panel">
        {trigger}
      </ContextMenu.Trigger>
      <ContextMenu.Portal>
        <ContextMenu.Positioner className="bui-positioner">
          <ContextMenu.Popup className="bui-floating bui-popup ui-panel">
            {items.map((item) => (
              <ContextMenu.Item key={item} className="bui-item">
                {item}
              </ContextMenu.Item>
            ))}
          </ContextMenu.Popup>
        </ContextMenu.Positioner>
      </ContextMenu.Portal>
    </ContextMenu.Root>
  )
}
