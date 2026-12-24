import { Popover } from '@base-ui/react/popover'

export interface BasePopoverProps {
  trigger: string
  title: string
  description: string
}

export function BasePopover({ trigger, title, description }: BasePopoverProps) {
  return (
    <Popover.Root>
      <Popover.Trigger className="ui-button ui-button--secondary">
        {trigger}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner className="bui-positioner" sideOffset={6}>
          <Popover.Popup className="bui-floating bui-popup bui-popup--text ui-panel">
            <Popover.Title className="bui-subtitle">{title}</Popover.Title>
            <Popover.Description>{description}</Popover.Description>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
