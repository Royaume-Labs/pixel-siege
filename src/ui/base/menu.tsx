import { Menu } from '@base-ui/react/menu'

/** @param {{ trigger: string, items: string[], className?: string }} props */
export function BaseMenu({
  trigger,
  items,
  className = 'ui-button ui-button--secondary',
}: { trigger: string; items: string[]; className?: string }) {
  return (
    <Menu.Root>
      <Menu.Trigger className={className}>{trigger}</Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner className="bui-positioner">
          <Menu.Popup className="bui-floating bui-popup ui-panel">
            {items.map((item) => (
              <Menu.Item key={item} className="bui-item">
                {item}
              </Menu.Item>
            ))}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
