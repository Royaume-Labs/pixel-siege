import { ScrollArea } from '@base-ui/react/scroll-area'

export interface BaseScrollAreaProps {
  lines: string[]
}

export function BaseScrollArea({ lines }: BaseScrollAreaProps) {
  return (
    <ScrollArea.Root className="bui-scroll ui-panel">
      <ScrollArea.Viewport className="bui-scroll__viewport">
        <ScrollArea.Content className="bui-content">
          {lines.map((line) => (
            <div key={line}>{line}</div>
          ))}
        </ScrollArea.Content>
      </ScrollArea.Viewport>
      <ScrollArea.Scrollbar className="bui-scroll__bar">
        <ScrollArea.Thumb className="bui-scroll__thumb" />
      </ScrollArea.Scrollbar>
    </ScrollArea.Root>
  )
}
