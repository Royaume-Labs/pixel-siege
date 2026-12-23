import { Toolbar } from '@base-ui/react/toolbar'

/** @param {{ label: string, actions: string[] }} props */
export function BaseToolbar({ label, actions }: { label: string; actions: string[] }) {
  return (
    <Toolbar.Root aria-label={label} className="bui-bar ui-panel">
      {actions.map((action) => (
        <Toolbar.Button key={action} className="bui-tab">
          {action}
        </Toolbar.Button>
      ))}
    </Toolbar.Root>
  )
}
