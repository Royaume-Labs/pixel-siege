import type { HudWholeMap } from '../../shared/types/hud.ts'

export interface FullMapProps {
  map: HudWholeMap
  /** Name of the key that closes it. */
  closeKey: string
}

const SIZE = 256
const POINTS = [
  ['N', '50%', '0%'],
  ['E', '100%', '50%'],
  ['S', '50%', '100%'],
  ['O', '0%', '50%'],
] as const

/**
 * The whole kingdom over the run: walls, closed chests, stations, the
 * zombies, the squad and the player, north up. Positions are in a 256 x 256
 * space. It only shows what the game publishes.
 */
export function FullMap({ map, closeKey }: FullMapProps) {
  const { walls, chests, enemies, players, player } = map

  return (
    <section className="full-map" aria-label="Carte du royaume">
      <header className="full-map__header">
        <p className="hud-kicker">Opération Royaume</p>
        <h2 className="full-map__title">Carte du royaume</h2>
        <p className="full-map__legend">
          <span className="full-map__swatch full-map__swatch--you" /> Vous
          <span className="full-map__swatch full-map__swatch--mate" /> Escouade
          <span className="full-map__swatch full-map__swatch--enemy" /> Zombies
          <span className="full-map__swatch full-map__swatch--chest" /> Coffres et stations
        </p>
      </header>
      <div className="full-map__paper">
        <svg className="full-map__map" viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" role="img" aria-label="Carte agrandie">
          {walls.map((wall, index) => (
            <rect key={`w${index}`} className="minimap__wall" {...wall} />
          ))}
          {chests.map((chest, index) => (
            <rect key={`c${index}`} className={`minimap__chest minimap__chest--${chest.content}`} x={chest.x - 2} y={chest.y - 2} width="4" height="4" />
          ))}
          {/* Two dots can share a pixel: a position is not a unique key. */}
          {enemies.map((enemy, index) => (
            <rect key={`e${index}`} className="minimap__enemy" x={enemy.x - 1.5} y={enemy.y - 1.5} width="3" height="3" />
          ))}
          {players.map((other, index) => (
            <rect key={`p${index}`} className="full-map__mate" x={other.x - 3} y={other.y - 3} width="6" height="6" />
          ))}
          <path
            className="minimap__player"
            shapeRendering="geometricPrecision"
            transform={`translate(${player.x} ${player.y}) rotate(${player.heading})`}
            d="M0 -8L6 7L0 3.5L-6 7Z"
          />
        </svg>
        {POINTS.map(([point, x, y]) => (
          <span key={point} className="full-map__point" style={{ left: x, top: y }} aria-hidden="true">
            {point}
          </span>
        ))}
      </div>
      <p className="full-map__hint" role="status">
        <kbd className="ui-kbd">{closeKey}</kbd> Fermer la carte
      </p>
    </section>
  )
}
