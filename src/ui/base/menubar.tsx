import { Menubar } from '@base-ui/react/menubar'
import { BaseMenu } from './menu.tsx'

export interface BaseMenubarProps {
  menus: { label: string; items: string[] }[]
}

export function BaseMenubar({ menus }: BaseMenubarProps) {
  return (
    <Menubar className="bui-bar ui-panel">
      {menus.map((menu) => (
        <BaseMenu
          key={menu.label}
          trigger={menu.label}
          items={menu.items}
          className="bui-tab"
        />
      ))}
    </Menubar>
  )
}
