import { Collapsible } from '@base-ui/react/collapsible'

/** @param {{ title: string, content: string }} props */
export function BaseCollapsible({ title, content }: { title: string; content: string }) {
  return (
    <Collapsible.Root className="ui-panel">
      <Collapsible.Trigger className="bui-row bui-disclosure">
        {title}
      </Collapsible.Trigger>
      <Collapsible.Panel className="bui-content">{content}</Collapsible.Panel>
    </Collapsible.Root>
  )
}
