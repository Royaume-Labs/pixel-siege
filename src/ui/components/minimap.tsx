import type { HudMinimap, HudZone } from "@/ui/screens/hud-types"
import { ZoneIcon } from "@/ui/components/zone-icon"

const SIZE = 128
const POINTS = ["N", "E", "S", "O"] as const

export interface MinimapProps extends HudMinimap {
  heading: number
  zone?: HudZone
  /** Key that opens the whole map, to say so under the minimap. */
  mapKey?: string
}

/**
 * Square tactical minimap, the name of the quarter under it, then the key of
 * the whole map: walls, chests, enemies and the player arrow, north up.
 * Positions are in a 128 x 128 map space.
 */
export const Minimap = ({ heading, walls, chests, enemies, zone, mapKey }: MinimapProps) => {
  return (
    <div className="minimap">
      <div className="minimap__screen hud-frame">
        <svg className="minimap__map" viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" role="img" aria-label="Carte">
          {walls.map((wall, index) => (
            <rect key={index} className="minimap__wall" {...wall} />
          ))}
          {chests.map((chest, index) => (
            <rect key={index} className={`minimap__chest minimap__chest--${chest.content}`} x={chest.x - 2} y={chest.y - 2} width="4" height="4" />
          ))}
          {/* Two dots can share a pixel: a position is not a unique key. */}
          {enemies.map((enemy, index) => (
            <rect key={index} className={`minimap__enemy minimap__enemy--${enemy.type}`} x={enemy.x - 2} y={enemy.y - 2} width="4" height="4" />
          ))}
          <path
            className="minimap__player"
            shapeRendering="geometricPrecision"
            transform={`translate(${SIZE / 2} ${SIZE / 2}) rotate(${heading})`}
            d="M0 -9L7 8L0 4L-7 8Z"
          />
        </svg>
        {POINTS.map((point) => (
          <span key={point} className={`minimap__point minimap__point--${point}`} aria-hidden="true">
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
      {mapKey && (
        <p className="minimap__key">
          <kbd className="ui-kbd">{mapKey}</kbd> Carte du royaume
        </p>
      )}
    </div>
  )
}
