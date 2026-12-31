import { Switch } from "@base-ui/react/switch"

export type BaseSwitchProps = Switch.Root.Props & { label: string }

export const BaseSwitch = ({ label, ...rest }: BaseSwitchProps) => {
  return (
    <label className="bui-choice">
      <Switch.Root className="bui-switch ui-panel" {...rest}>
        <Switch.Thumb className="bui-switch__thumb" />
      </Switch.Root>
      {label}
    </label>
  )
}
