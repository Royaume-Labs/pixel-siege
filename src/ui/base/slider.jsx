import { Slider } from '@base-ui/react/slider'

/** @param {{ label: string, defaultValue: number }} props */
export function BaseSlider({ label, defaultValue }) {
  return (
    <Slider.Root defaultValue={defaultValue} className="bui-measure">
      <Slider.Label>{label}</Slider.Label>
      <Slider.Value />
      <Slider.Control className="bui-slider">
        <Slider.Track className="bui-slider__track ui-panel">
          <Slider.Indicator className="bui-indicator" />
          <Slider.Thumb className="bui-slider__thumb" />
        </Slider.Track>
      </Slider.Control>
    </Slider.Root>
  )
}
