import type { MapPosition, MapRect } from './hud-types.ts'
import { useState, type KeyboardEvent, type MouseEvent } from 'react'
import { Button } from '../components/button.tsx'
import { Dialog } from '../components/dialog.tsx'

/** Metres moved by an arrow key. */
const STEP = 8

export interface MissileTargetingProps {
  /** Largest coordinate of the map, either way. */
  limit: number
  position: MapPosition
  /** Roads and walls of the map, in metres. */
  roads?: readonly MapRect[]
  walls?: readonly MapRect[]
  onFire: (target: MapPosition) => void
  onCancel: () => void
}

/**
 * Full map on which the target of the strike is picked, with the pointer or
 * with the arrow keys.
 */
export function MissileTargeting({
  limit,
  position,
  roads = [],
  walls = [],
  onFire,
  onCancel,
}: MissileTargetingProps) {
  const [target, setTarget] = useState(position)
  const clamp = (value: number) =>
    Math.round(Math.max(-limit, Math.min(limit, value)))

  function pick(event: MouseEvent<SVGSVGElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const at = (offset: number, size: number) =>
      clamp((offset / size) * limit * 2 - limit)
    setTarget({
      x: at(event.clientX - box.left, box.width),
      z: at(event.clientY - box.top, box.height),
    })
  }

  function move(event: KeyboardEvent) {
    const [x, z] =
      {
        ArrowLeft: [-STEP, 0],
        ArrowRight: [STEP, 0],
        ArrowUp: [0, -STEP],
        ArrowDown: [0, STEP],
      }[event.key] ?? []
    if (x === undefined) return
    event.preventDefault()
    setTarget((at) => ({ x: clamp(at.x + x), z: clamp(at.z + z!) }))
  }

  const mark = limit / 20

  return (
    <Dialog
      title="Frappe"
      subtitle="Choisissez la zone à viser."
      onClose={onCancel}
    >
      <div className="missile-targeting">
        <svg
          className="missile-targeting__map"
          viewBox={`${-limit} ${-limit} ${limit * 2} ${limit * 2}`}
          role="application"
          aria-label={`Carte, cible en X ${target.x}, Z ${target.z}`}
          tabIndex={0}
          data-autofocus
          onClick={pick}
          onKeyDown={(event) => {
            move(event)
            if (event.key === 'Enter') onFire(target)
          }}
        >
          {roads.map((road, index) => (
            <rect key={index} className="minimap__road" {...road} />
          ))}
          {walls.map((wall, index) => (
            <rect key={index} className="minimap__wall" {...wall} />
          ))}
          <circle
            className="missile-targeting__player"
            cx={position.x}
            cy={position.z}
            r={mark / 2}
          />
          <g
            className="missile-targeting__target"
            transform={`translate(${target.x} ${target.z})`}
          >
            <circle r={mark} />
            <path
              d={`M${-mark * 1.6} 0H${mark * 1.6}M0 ${-mark * 1.6}V${mark * 1.6}`}
            />
          </g>
        </svg>
        <div className="ui-actions">
          <Button onClick={onCancel}>Annuler</Button>
          <Button variant="primary" onClick={() => onFire(target)}>
            Tirer
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
