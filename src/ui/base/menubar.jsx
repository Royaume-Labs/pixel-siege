import { Menubar } from '@base-ui/react/menubar'
import { BaseMenu } from './menu.jsx'

/** @param {{ menus: { label: string, items: string[] }[] }} props */
export function BaseMenubar({ menus }) {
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
