import type { HudMinimap, HudZone, MapPosition } from '../screens/hud-types.ts'
import { HudFrame } from './hud-frame.tsx'
import { ZoneIcon } from './zone-icon.tsx'

const SIZE = 128
const ROAD_WIDTH = 12
const FRAME_SHAPE = '34,0 666,0 700,34 700,838 660,878 0,878 0,34'

export interface MinimapProps extends HudMinimap {
  heading: number
  zone?: HudZone
  launcher?: MapPosition | null
}

/**
 * Square pixel minimap with the name of the quarter under it, in one frame:
 * roads, walls, chests, enemies and the player arrow, north up. Positions are
 * in a 128 x 128 map space.
 */
export function Minimap({
  heading,
  walls,
  roads,
  chests,
  enemies,
  zone,
  launcher,
}: MinimapProps) {
  const roadOffset = (SIZE - ROAD_WIDTH) / 2

  return (
    <HudFrame className="minimap" shape={FRAME_SHAPE} size={[700, 878]}>
      <div className="minimap__screen">
        <svg
          className="minimap__map"
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          shapeRendering="crispEdges"
          role="img"
          aria-label="Carte"
        >
          {roads ? (
            roads.map((road, index) => (
              <rect key={index} className="minimap__road" {...road} />
            ))
          ) : (
            <path
              className="minimap__road"
              d={`M0 ${roadOffset}h${SIZE}v${ROAD_WIDTH}h-${SIZE}zM${roadOffset} 0h${ROAD_WIDTH}v${SIZE}h-${ROAD_WIDTH}z`}
            />
          )}
          {walls.map((wall, index) => (
            <rect key={index} className="minimap__wall" {...wall} />
          ))}
          {chests.map((chest, index) => (
            <rect
              key={index}
              className={`minimap__chest minimap__chest--${chest.content}`}
              x={chest.x - 2}
              y={chest.y - 2}
              width="4"
              height="4"
            />
          ))}
          {/* Two dots can share a pixel: a position is not a unique key. */}
          {enemies.map((enemy, index) => (
            <rect
              key={index}
              className={`minimap__enemy minimap__enemy--${enemy.type}`}
              x={enemy.x - 2}
              y={enemy.y - 2}
              width="4"
              height="4"
            />
          ))}
          <path
            className="minimap__player"
            shapeRendering="geometricPrecision"
            transform={`translate(${SIZE / 2} ${SIZE / 2}) rotate(${heading})`}
            d="M0 -9L7 8L0 4L-7 8Z"
          />
        </svg>
        {['N', 'E', 'S', 'O'].map((point) => (
          <span
            key={point}
            className={`minimap__point minimap__point--${point}`}
            aria-hidden="true"
          >
            {point}
          </span>
        ))}
      </div>
      {zone && (
        <div className="minimap__zone">
          <ZoneIcon kind={zone.kind} />
          <p>
            <strong>{zone.name}</strong>
            <small>Zone de combat</small>
          </p>
        </div>
      )}
      {launcher && (
        <p className="minimap__coordinates">
          Missiles : X {launcher.x} · Z {launcher.z}
        </p>
      )}
    </HudFrame>
  )
}
