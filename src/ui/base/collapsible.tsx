import { Collapsible } from '@base-ui/react/collapsible'

export interface BaseCollapsibleProps {
  title: string
  content: string
}

export function BaseCollapsible({ title, content }: BaseCollapsibleProps) {
  return (
    <Collapsible.Root className="ui-panel">
      <Collapsible.Trigger className="bui-row bui-disclosure">
        {title}
      </Collapsible.Trigger>
      <Collapsible.Panel className="bui-content">{content}</Collapsible.Panel>
    </Collapsible.Root>
  )
}
