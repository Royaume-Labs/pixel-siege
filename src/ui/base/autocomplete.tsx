import { Autocomplete } from '@base-ui/react/autocomplete'

export interface BaseAutocompleteProps {
  label: string
  items: string[]
}

export function BaseAutocomplete({ label, items }: BaseAutocompleteProps) {
  return (
    <Autocomplete.Root items={items}>
      <Autocomplete.Input
        aria-label={label}
        placeholder={label}
        className="bui-control ui-panel"
      />
      <Autocomplete.Portal>
        <Autocomplete.Positioner className="bui-positioner" sideOffset={6}>
          <Autocomplete.Popup className="bui-floating bui-popup ui-panel">
            <Autocomplete.Empty className="bui-empty">
              Aucun résultat
            </Autocomplete.Empty>
            <Autocomplete.List>
              {(item) => (
                <Autocomplete.Item key={item} value={item} className="bui-item">
                  {item}
                </Autocomplete.Item>
              )}
            </Autocomplete.List>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  )
}
