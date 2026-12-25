import type { HudMinimap, MapPosition } from '../screens/hud-types.ts'
import { Panel } from './panel.tsx'

const SIZE = 128
const ROAD_WIDTH = 12

export interface MinimapProps extends HudMinimap {
  heading: number
  position?: MapPosition
  launcher?: MapPosition | null
}

/**
 * Square pixel minimap in the top right corner, drawn like the legacy one:
 * roads, walls, chests, enemies and the player arrow. Positions are in a
 * 128 x 128 map space.
 */
export function Minimap({
  heading,
  walls,
  roads,
  chests,
  enemies,
  position,
  launcher,
}: MinimapProps) {
  const roadOffset = (SIZE - ROAD_WIDTH) / 2

  return (
    <Panel as="div" className="minimap">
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
          d="M0 -6L4.5 5L0 2.5L-4.5 5Z"
        />
      </svg>
      {position && (
        <p className="minimap__coordinates">
          X {position.x} · Z {position.z}
        </p>
      )}
      {launcher && (
        <p className="minimap__coordinates minimap__coordinates--launcher">
          Missiles : X {launcher.x} · Z {launcher.z}
        </p>
      )}
    </Panel>
  )
}
