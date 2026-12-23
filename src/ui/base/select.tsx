import { Select } from '@base-ui/react/select'

/** @param {{ label: string, items: { value: string, label: string }[] }} props */
export function BaseSelect({ label, items, ...rest }: { label: string; items: { value: string; label: string }[] }) {
  return (
    <Select.Root items={items} defaultValue={items[0].value} {...rest}>
      <Select.Trigger
        aria-label={label}
        className="bui-control bui-disclosure ui-panel"
      >
        <Select.Value />
      </Select.Trigger>
      <Select.Portal>
        <Select.Positioner className="bui-positioner" sideOffset={6}>
          <Select.Popup className="bui-floating bui-popup ui-panel">
            <Select.List>
              {items.map((item) => (
                <Select.Item
                  key={item.value}
                  value={item.value}
                  className="bui-item"
                >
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
