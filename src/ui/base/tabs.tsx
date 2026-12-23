import { Tabs } from '@base-ui/react/tabs'

/** @param {{ tabs: { label: string, content: string }[] }} props */
export function BaseTabs({ tabs }: { tabs: { label: string; content: string }[] }) {
  return (
    <Tabs.Root defaultValue={tabs[0].label}>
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
