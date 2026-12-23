const VISIBLE_RANGE_DEGREES = 120
const TICK_STEP_DEGREES = 15
const CARDINAL_LABELS = Object.freeze({
  0: 'N',
  45: 'NE',
  90: 'E',
  135: 'SE',
  180: 'S',
  225: 'SO',
  270: 'O',
  315: 'NO',
})

/**
 * Builds the ticks visible around the heading. Each tick carries its
 * horizontal position in percent of the bar, relative to the centre.
 *
 * @param {number} heading Heading in degrees.
 * @returns {{ key: number, left: number, label: string, cardinal: boolean }[]}
 */
function getCompassTicks(heading: number): { key: number; left: number; label: string; cardinal: boolean }[] {
  const halfRange = VISIBLE_RANGE_DEGREES / 2
  const first =
    Math.ceil((heading - halfRange) / TICK_STEP_DEGREES) * TICK_STEP_DEGREES
  const ticks = []

  for (
    let angle = first;
    angle <= heading + halfRange;
    angle += TICK_STEP_DEGREES
  ) {
    const normalized = ((angle % 360) + 360) % 360
    const offset = angle - heading
    const cardinal = normalized in CARDINAL_LABELS
    ticks.push({
      key: angle,
      left: 50 + (offset / VISIBLE_RANGE_DEGREES) * 100,
      label: cardinal ? CARDINAL_LABELS[normalized] : String(normalized),
      cardinal,
    })
  }

  return ticks
}

/**
 * Top compass bar: heading ticks scrolling under a fixed centre marker.
 *
 * @param {{ heading: number }} props
 */
export function CompassBar({ heading }: { heading: number }) {
  const normalizedHeading = ((Math.round(heading) % 360) + 360) % 360

  return (
    <div
      className="compass-bar"
      role="img"
      aria-label={`Cap ${normalizedHeading} degrés`}
    >
      <div className="compass-bar__strip">
        {getCompassTicks(heading).map((tick) => (
          <span
            key={tick.key}
            className={
              tick.cardinal
                ? 'compass-bar__tick compass-bar__tick--cardinal'
                : 'compass-bar__tick'
            }
            style={{ left: `${tick.left}%` }}
          >
            <span className="compass-bar__mark" />
            <span className="compass-bar__label">{tick.label}</span>
          </span>
        ))}
      </div>
      <span className="compass-bar__pointer" />
    </div>
  )
}
