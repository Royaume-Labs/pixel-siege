import { Select } from "@base-ui/react/select"

export type BaseSelectProps = Omit<Select.Root.Props<string>, "items"> & {
  label: string
  items: {
    value: string
    label: string
    /** A picture beside the name, in the list. */
    image?: string
  }[]
}

export const BaseSelect = ({ label, items, ...rest }: BaseSelectProps) => {
  return (
    <Select.Root items={items} defaultValue={items[0].value} {...rest}>
      <Select.Trigger aria-label={label} className="bui-control bui-disclosure ui-panel">
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="bui-positioner" sideOffset={6}>
          <Select.Popup className="bui-floating bui-popup ui-panel">
            <Select.List>
              {items.map((item) => (
                <Select.Item key={item.value} value={item.value} className="bui-item">
                  {item.image && <img className="bui-item__image" src={item.image} alt="" loading="lazy" />}
                  <Select.ItemText>{item.label}</Select.ItemText>
                  <Select.ItemIndicator>■</Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.List>
          </Select.Popup>
        </Select.Positioner>
      </Select.Portal>
    </Select.Root>
  )
}
