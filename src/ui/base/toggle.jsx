import { Toggle } from '@base-ui/react/toggle'

/** @param {{ value?: string, children: React.ReactNode }} props */
export function BaseToggle(props) {
  return <Toggle className="bui-tab bui-toggle ui-panel" {...props} />
}
