import { Switch } from '@base-ui/react/switch'

/** @param {{ label: string, defaultChecked?: boolean }} props */
export function BaseSwitch({ label, ...rest }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="bui-choice">
      <Switch.Root className="bui-switch ui-panel" {...rest}>
        <Switch.Thumb className="bui-switch__thumb" />
      </Switch.Root>
      {label}
    </label>
  )
}
