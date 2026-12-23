import { Tooltip } from '@base-ui/react/tooltip'

export interface BaseTooltipProps {
  trigger: string
  content: string
}

export function BaseTooltip({ trigger, content }: BaseTooltipProps) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger className="ui-button ui-button--secondary">
        {trigger}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Positioner className="bui-positioner" sideOffset={6}>
          <Tooltip.Popup className="bui-floating bui-popup bui-popup--text ui-panel">
            {content}
          </Tooltip.Popup>
        </Tooltip.Positioner>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
