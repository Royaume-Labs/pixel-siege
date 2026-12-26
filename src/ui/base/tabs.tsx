import type { ReactNode } from 'react'
import { Tabs } from '@base-ui/react/tabs'

export interface BaseTabsProps {
  tabs: { label: string; content: ReactNode }[]
}

export function BaseTabs({ tabs }: BaseTabsProps) {
  return (
    <Tabs.Root
      className="side-nav"
      orientation="vertical"
      defaultValue={tabs[0].label}
    >
      <Tabs.List className="bui-bar ui-panel">
        {tabs.map((tab) => (
          <Tabs.Tab key={tab.label} value={tab.label} className="bui-tab">
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel key={tab.label} value={tab.label} className="bui-content">
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  )
}
