import { useRef, useState, type PointerEvent } from 'react'
import type { BindableAction } from '../../shared/constants/controls.ts'

/** Mouse pixels one pixel of finger drag is worth. */
const LOOK_SPEED = 2.2
/** Pixels from the centre of the stick to its rim. */
const STICK_RADIUS = 56
/** Share of the radius under which a direction is not taken. */
const DEAD_ZONE = 0.35

/** What the controls drive: the input system of the game. */
export interface TouchInput {
  pressTouch(action: BindableAction): void
  releaseTouch(action: BindableAction): void
  toggleTouch(action: BindableAction): void
  addLook(x: number, y: number): void
  isDown(action: string): boolean
}

export interface TouchControlsProps {
  input: TouchInput
  /** Stage of the arrival while it is flown in: only what it takes shows. */
  arrival?: string
  /** Something in reach can be picked up, opened or bought. */
  interact: boolean
  online: boolean
}

function capture(event: PointerEvent) {
  event.preventDefault()
  event.currentTarget.setPointerCapture?.(event.pointerId)
}

/** Drags of one finger, as moves since the previous event. */
function useDrag(input: TouchInput) {
  const last = useRef(new Map<number, { x: number; y: number }>())
  return {
    start(event: PointerEvent) {
      last.current.set(event.pointerId, {
        x: event.clientX,
        y: event.clientY,
      })
    },
    move(event: PointerEvent) {
      const from = last.current.get(event.pointerId)
      if (!from) return
      input.addLook(
        (event.clientX - from.x) * LOOK_SPEED,
        (event.clientY - from.y) * LOOK_SPEED,
      )
      this.start(event)
    },
    stop(event: PointerEvent) {
      last.current.delete(event.pointerId)
    },
  }
}

/** The movement stick, centred where the thumb lands. */
function Stick({ input }: { input: TouchInput }) {
  const origin = useRef<{ id: number; x: number; y: number } | null>(null)
  const held = useRef(new Set<BindableAction>())
  const [knob, setKnob] = useState({ x: 0, y: 0 })

  function hold(wanted: Partial<Record<BindableAction, boolean>>) {
    for (const [action, down] of Object.entries(wanted) as [
      BindableAction,
      boolean,
    ][]) {
      if (down === held.current.has(action)) continue
      if (down) {
        held.current.add(action)
        input.pressTouch(action)
      } else {
        held.current.delete(action)
        input.releaseTouch(action)
      }
    }
  }

  function move(event: PointerEvent) {
    const from = origin.current
    if (from?.id !== event.pointerId) return
    const by = { x: event.clientX - from.x, y: event.clientY - from.y }
    const reach = Math.max(1, Math.hypot(by.x, by.y) / STICK_RADIUS)
    const x = by.x / reach / STICK_RADIUS
    const y = by.y / reach / STICK_RADIUS
    setKnob({ x: x * STICK_RADIUS, y: y * STICK_RADIUS })
    hold({
      'move-forward': y < -DEAD_ZONE,
      'move-backward': y > DEAD_ZONE,
      'move-left': x < -DEAD_ZONE,
      'move-right': x > DEAD_ZONE,
    })
  }

  function end(event: PointerEvent) {
    if (origin.current?.id !== event.pointerId) return
    origin.current = null
    setKnob({ x: 0, y: 0 })
    hold({
      'move-forward': false,
      'move-backward': false,
      'move-left': false,
      'move-right': false,
    })
  }

  return (
    <div
      className="touch-controls__stick"
      aria-label="Se déplacer"
      onPointerDown={(event) => {
        if (origin.current) return
        capture(event)
        origin.current = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
        }
      }}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      <span className="touch-controls__base">
        <span
          className="touch-controls__knob"
          style={{ translate: `${knob.x}px ${knob.y}px` }}
        />
      </span>
    </div>
  )
}

/**
 * On-screen controls of a run: a stick on the left, the view dragged anywhere
 * else and the actions under the right thumb.
 */
export function TouchControls({
  input,
  arrival,
  interact,
  online,
}: TouchControlsProps) {
  const drag = useDrag(input)
  const [more, setMore] = useState(false)
  const [aiming, setAiming] = useState(() => input.isDown('aim'))

  /** Held while the finger stays; `look` lets the same finger aim around. */
  function button(
    action: BindableAction,
    label: string,
    name: string = action,
    look = false,
  ) {
    function end(event: PointerEvent) {
      drag.stop(event)
      input.releaseTouch(action)
    }
    return (
      <button
        type="button"
        className={`touch-controls__button touch-controls__button--${name}`}
        onPointerDown={(event) => {
          capture(event)
          if (look) drag.start(event)
          input.pressTouch(action)
        }}
        onPointerMove={look ? drag.move.bind(drag) : undefined}
        onPointerUp={end}
        onPointerCancel={end}
      >
        {label}
      </button>
    )
  }

  return (
    <div
      className="touch-controls"
      onContextMenu={(event) => event.preventDefault()}
    >
      <div
        className="touch-controls__look"
        onPointerDown={(event) => {
          capture(event)
          drag.start(event)
        }}
        onPointerMove={drag.move.bind(drag)}
        onPointerUp={drag.stop}
        onPointerCancel={drag.stop}
      />
      {/* In the air, the stick steers the parachute. */}
      {(!arrival || arrival === 'freefall' || arrival === 'canopy') && (
        <Stick input={input} />
      )}
      {!arrival && (
        <>
          {button('fire', 'TIR', 'fire', true)}
          <button
            type="button"
            className="touch-controls__button touch-controls__button--aim"
            aria-pressed={aiming}
            onPointerDown={(event) => {
              event.preventDefault()
              input.toggleTouch('aim')
              setAiming(input.isDown('aim'))
            }}
          >
            VISER
          </button>
          {button('jump', 'SAUT')}
          {button('dash', 'BOOST')}
          {button('slide', 'GLISSE')}
          {button('reload', 'RECH.')}
          {button('shield', 'BOUCL.')}
          {button('throw-grenade', 'GREN.', 'throw-grenade', true)}
          {button('use-medkit', 'SOIN')}
          {interact && button('interact', 'ACTION')}
        </>
      )}
      <div className="touch-controls__top">
        {online && button('open-chat', 'TCHAT', 'small')}
        {online && button('push-to-talk', 'PARLER', 'small')}
        {arrival === 'canopy' &&
          button('toggle-night-vision', 'VISION', 'small')}
        {!arrival && (
          <button
            type="button"
            className="touch-controls__button touch-controls__button--small"
            aria-expanded={more}
            onPointerDown={() => setMore(!more)}
          >
            PLUS
          </button>
        )}
        {button('toggle-pause', 'PAUSE', 'small')}
      </div>
      {more && !arrival && (
        <div className="touch-controls__more">
          {button('toggle-view', 'VUE', 'small')}
          {button('drop-weapon', 'LÂCHER', 'small')}
          {button('gesture-fist-bump', 'CHECK', 'small')}
          {button('gesture-taunt', 'NARGUER', 'small')}
          {button('toggle-audio', 'SON', 'small')}
          {online && button('toggle-voice', 'MICRO', 'small')}
        </div>
      )}
    </div>
  )
}
