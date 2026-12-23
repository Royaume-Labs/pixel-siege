import { Drawer } from '@base-ui/react/drawer'

/** @param {{ trigger: string, title: string, description: string }} props */
export function BaseDrawer({ trigger, title, description }) {
  return (
    <Drawer.Root swipeDirection="right">
      <Drawer.Trigger className="ui-button ui-button--secondary">
        {trigger}
      </Drawer.Trigger>
      <Drawer.Portal>
        <Drawer.Backdrop className="bui-backdrop" />
        <Drawer.Viewport className="bui-drawer-viewport">
          <Drawer.Popup className="bui-floating bui-drawer ui-panel">
            <Drawer.Content>
              <Drawer.Title className="bui-title ui-title">
                {title}
              </Drawer.Title>
              <Drawer.Description>{description}</Drawer.Description>
              <Drawer.Close className="ui-button ui-button--secondary">
                FERMER
              </Drawer.Close>
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  )
}
