import { Toolbar } from '@base-ui/react/toolbar'

export interface BaseToolbarProps {
  label: string
  actions: string[]
}

export function BaseToolbar({ label, actions }: BaseToolbarProps) {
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
