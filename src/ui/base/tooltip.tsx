import { Tooltip } from '@base-ui/react/tooltip'

/** @param {{ trigger: string, content: string }} props */
export function BaseTooltip({ trigger, content }: { trigger: string; content: string }) {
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
