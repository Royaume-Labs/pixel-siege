import { Slider } from "@base-ui/react/slider"

export type BaseSliderProps = Slider.Root.Props<number> & { label: string }

/** Other props go to the root. */
export const BaseSlider = ({ label, ...rest }: BaseSliderProps) => {
  return (
    <Slider.Root className="bui-measure" {...rest}>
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
