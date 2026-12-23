import { Input } from '@base-ui/react/input'

/** @param {React.ComponentProps<'input'>} props */
export function BaseInput(props) {
  return <Input className="bui-control ui-panel" {...props} />
}
