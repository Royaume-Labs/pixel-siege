import { Accordion } from '@base-ui/react/accordion'

export interface BaseAccordionProps {
  items: { title: string; content: string }[]
}

export function BaseAccordion({ items }: BaseAccordionProps) {
  return (
    <Accordion.Root className="bui-stack">
      {items.map((item) => (
        <Accordion.Item key={item.title} className="ui-panel">
          <Accordion.Header className="bui-reset">
            <Accordion.Trigger className="bui-row bui-disclosure">
              {item.title}
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="bui-content">
            {item.content}
          </Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  )
}
