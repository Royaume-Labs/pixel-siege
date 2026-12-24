import { NavigationMenu } from '@base-ui/react/navigation-menu'

export interface BaseNavigationMenuProps {
  label: string
  links: string[]
}

export function BaseNavigationMenu({ label, links }: BaseNavigationMenuProps) {
  return (
    <NavigationMenu.Root>
      <NavigationMenu.List className="bui-bar bui-reset ui-panel">
        <NavigationMenu.Item>
          <NavigationMenu.Trigger className="bui-tab">
            {label}
          </NavigationMenu.Trigger>
          <NavigationMenu.Content className="bui-stack">
            {links.map((link) => (
              <NavigationMenu.Link key={link} href="#" className="bui-item">
                {link}
              </NavigationMenu.Link>
            ))}
          </NavigationMenu.Content>
        </NavigationMenu.Item>
      </NavigationMenu.List>
      <NavigationMenu.Portal>
        <NavigationMenu.Positioner className="bui-positioner" sideOffset={6}>
          <NavigationMenu.Popup className="bui-floating bui-popup ui-panel">
            <NavigationMenu.Viewport />
          </NavigationMenu.Popup>
        </NavigationMenu.Positioner>
      </NavigationMenu.Portal>
    </NavigationMenu.Root>
  )
}
