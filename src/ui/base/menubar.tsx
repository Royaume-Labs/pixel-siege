import { Menubar } from '@base-ui/react/menubar'
import { BaseMenu } from './menu.tsx'

/** @param {{ menus: { label: string, items: string[] }[] }} props */
export function BaseMenubar({ menus }: { menus: { label: string; items: string[] }[] }) {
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
