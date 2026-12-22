import { SvgIcon } from './svg-icon.jsx'

const MINIMAP_RADIUS = 60
const MARKER_SIZE = 6

/**
 * Keeps a relative position (-1 to 1 on each axis) inside the minimap disc,
 * projecting markers beyond the range onto its edge.
 *
 * @param {{ x: number, y: number }} point
 * @returns {{ x: number, y: number }} Position in SVG units around the centre.
 */
function toMinimapPosition({ x, y }) {
  const length = Math.hypot(x, y)
  const scale = length > 1 ? 1 / length : 1
  return { x: x * scale * MINIMAP_RADIUS, y: y * scale * MINIMAP_RADIUS }
}

/**
 * Minimap in the top right corner: player arrow at the centre, objective and
 * enemy markers, zoom buttons, zone name and clock.
 *
 * @param {{
 *   heading: number,
 *   zoneName: string,
 *   time: string,
 *   objectives: { x: number, y: number }[],
 *   enemies: { x: number, y: number }[],
 *   onZoomIn?: () => void,
 *   onZoomOut?: () => void,
 * }} props
 */
export function Minimap({
  heading,
  zoneName,
  time,
  objectives,
  enemies,
  onZoomIn,
  onZoomOut,
}) {
  return (
    <section className="minimap" aria-label="Carte">
      <svg
        className="minimap__map"
        viewBox="-70 -70 140 140"
        aria-hidden="true"
        focusable="false"
      >
        <circle className="minimap__terrain" cx="0" cy="0" r="66" />
        <path className="minimap__grid" d="M-66 0H66M0 -66V66" />
        {objectives.map((point, index) => {
          const { x, y } = toMinimapPosition(point)
          return (
            <path
              key={`objective-${index}`}
              className="minimap__objective"
              d={`M${x} ${y - MARKER_SIZE}L${x + MARKER_SIZE} ${y}L${x} ${y + MARKER_SIZE}L${x - MARKER_SIZE} ${y}Z`}
            />
          )
        })}
        {enemies.map((point, index) => {
          const { x, y } = toMinimapPosition(point)
          return (
            <g key={`enemy-${index}`} className="minimap__enemy">
              <circle cx={x} cy={y} r={MARKER_SIZE / 2 + 1} />
              <path d={`M${x - 3} ${y}H${x + 3}M${x} ${y - 3}V${y + 3}`} />
            </g>
          )
        })}
        <path
          className="minimap__player"
          transform={`rotate(${heading})`}
          d="M0 -9L6 7L0 3L-6 7Z"
        />
      </svg>

      <div className="minimap__zoom">
        <button
          type="button"
          className="minimap__zoom-button"
          aria-label="Zoom avant"
          disabled={!onZoomIn}
          onClick={onZoomIn}
        >
          <SvgIcon name="plus" />
        </button>
        <button
          type="button"
          className="minimap__zoom-button"
          aria-label="Zoom arrière"
          disabled={!onZoomOut}
          onClick={onZoomOut}
        >
          <SvgIcon name="minus" />
        </button>
      </div>

      <footer className="minimap__footer">
        <span className="minimap__zone">
          <SvgIcon name="diamond" className="minimap__zone-icon" />
          {zoneName}
        </span>
        <span className="minimap__time">{time}</span>
      </footer>
    </section>
  )
}
