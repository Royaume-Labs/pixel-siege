import { Combobox } from '@base-ui/react/combobox'

export interface BaseComboboxProps {
  label: string
  items: string[]
}

export function BaseCombobox({ label, items }: BaseComboboxProps) {
  return (
    <Combobox.Root items={items}>
      <Combobox.Input
        aria-label={label}
        placeholder={label}
        className="bui-control ui-panel"
      />
      <Combobox.Portal>
        <Combobox.Positioner className="bui-positioner" sideOffset={6}>
          <Combobox.Popup className="bui-floating bui-popup ui-panel">
            <Combobox.Empty className="bui-empty">
              Aucun résultat
            </Combobox.Empty>
            <Combobox.List>
              {(item) => (
                <Combobox.Item key={item} value={item} className="bui-item">
                  {item}
                  <Combobox.ItemIndicator>■</Combobox.ItemIndicator>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  )
}
