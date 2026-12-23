import { Accordion } from '@base-ui/react/accordion'

/** @param {{ items: { title: string, content: string }[] }} props */
export function BaseAccordion({ items }: { items: { title: string; content: string }[] }) {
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
