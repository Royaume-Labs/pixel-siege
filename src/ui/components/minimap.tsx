import { Panel } from './panel.tsx'

const SIZE = 128
const ROAD_WIDTH = 12

/**
 * Square pixel minimap in the top right corner, drawn like the legacy one:
 * roads, walls, chests, enemies and the player arrow. Positions are in a
 * 128 x 128 map space.
 *
 * @param {{
 *   heading: number,
 *   walls: { x: number, y: number, width: number, height: number }[],
 *   chests: { x: number, y: number, content: 'weapon' | 'supply' }[],
 *   enemies: { x: number, y: number, type: string }[],
 *   position?: { x: number, z: number },
 *   launcher?: { x: number, z: number } | null,
 * }} props
 */
export function Minimap({
  heading,
  walls,
  chests,
  enemies,
  position,
  launcher,
}: {
    heading: number
    walls: { x: number; y: number; width: number; height: number }[]
    chests: { x: number; y: number; content: 'weapon' | 'supply' }[]
    enemies: { x: number; y: number; type: string }[]
    position?: { x: number; z: number }
    launcher?: { x: number; z: number } | null
  }) {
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
        <path
          className="minimap__road"
          d={`M0 ${roadOffset}h${SIZE}v${ROAD_WIDTH}h-${SIZE}zM${roadOffset} 0h${ROAD_WIDTH}v${SIZE}h-${ROAD_WIDTH}z`}
        />
        {walls.map((wall) => (
          <rect
            key={`${wall.x}-${wall.y}-${wall.width}-${wall.height}`}
            className="minimap__wall"
            {...wall}
          />
        ))}
        {chests.map((chest) => (
          <rect
            key={`${chest.x}-${chest.y}`}
            className={`minimap__chest minimap__chest--${chest.content}`}
            x={chest.x - 2}
            y={chest.y - 2}
            width="4"
            height="4"
          />
        ))}
        {enemies.map((enemy) => (
          <rect
            key={`${enemy.x}-${enemy.y}`}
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
