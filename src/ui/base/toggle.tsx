import { Toggle } from '@base-ui/react/toggle'

export function BaseToggle(props: {
  value?: string
  children: React.ReactNode
}) {
  return <Toggle className="bui-tab bui-toggle ui-panel" {...props} />
}
