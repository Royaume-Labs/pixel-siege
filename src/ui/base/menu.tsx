import { Menu } from '@base-ui/react/menu'

export interface BaseMenuProps {
  trigger: string
  items: string[]
  className?: string
}

export function BaseMenu({
  trigger,
  items,
  className = 'ui-button ui-button--secondary',
}: BaseMenuProps) {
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
