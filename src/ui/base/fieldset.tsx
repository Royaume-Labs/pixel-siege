import { Fieldset } from '@base-ui/react/fieldset'

export interface BaseFieldsetProps {
  legend: string
  children: React.ReactNode
}

export function BaseFieldset({ legend, children }: BaseFieldsetProps) {
  return (
    <Fieldset.Root className="bui-fieldset ui-panel">
      <Fieldset.Legend className="bui-legend">{legend}</Fieldset.Legend>
      {children}
    </Fieldset.Root>
  )
}
