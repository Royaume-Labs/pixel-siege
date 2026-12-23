import { Fieldset } from '@base-ui/react/fieldset'

/** @param {{ legend: string, children: React.ReactNode }} props */
export function BaseFieldset({ legend, children }: { legend: string; children: React.ReactNode }) {
  return (
    <Fieldset.Root className="bui-fieldset ui-panel">
      <Fieldset.Legend className="bui-legend">{legend}</Fieldset.Legend>
      {children}
    </Fieldset.Root>
  )
}
