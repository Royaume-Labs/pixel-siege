import { ContextMenu } from '@base-ui/react/context-menu'

/** @param {{ trigger: string, items: string[] }} props */
export function BaseContextMenu({ trigger, items }: { trigger: string; items: string[] }) {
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
