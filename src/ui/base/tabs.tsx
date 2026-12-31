import type { ReactNode } from "react"
import { Tabs } from "@base-ui/react/tabs"

export interface BaseTabsProps {
  tabs: {
    label: string
    /** What the tab is worth to the page; its label where absent. */
    value?: string
    /** A small picture before the label, as a thing to change in a list of them. */
    icon?: ReactNode
    content: ReactNode
  }[]
  /** The tab shown; given, the page leads the tabs and `onValueChange` says what was picked. */
  value?: string
  onValueChange?: (value: string) => void
}

const keyOf = ({ label, value }: BaseTabsProps["tabs"][number]) => value ?? label

export const BaseTabs = ({ tabs, value, onValueChange }: BaseTabsProps) => {
  return (
    <Tabs.Root className="side-nav" orientation="vertical" defaultValue={tabs[0] && keyOf(tabs[0])} value={value} onValueChange={onValueChange}>
      <Tabs.List className="bui-bar ui-panel">
        {tabs.map((tab) => (
          <Tabs.Tab key={keyOf(tab)} value={keyOf(tab)} className="bui-tab">
            {tab.icon && <span className="bui-tab__icon">{tab.icon}</span>}
            {tab.label}
          </Tabs.Tab>
        ))}
      </Tabs.List>
      {tabs.map((tab) => (
        <Tabs.Panel key={keyOf(tab)} value={keyOf(tab)} className="bui-content">
          {tab.content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  )
}
