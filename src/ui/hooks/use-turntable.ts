import { useEffect, useEffectEvent, useRef } from "react"

/** Radians a twentieth of a second: a full turn in about a minute. */
const STEP = 0.006
/** Share of the way back covered each frame: the return slows down as it ends. */
const BACK = 0.08

/**
 * A model that turns while `on`, then comes back to where it stood, turning
 * the other way. `turn` moves it by an angle in radians.
 */
export const useTurntable = (on: boolean, turn: (angle: number) => void) => {
  /** What was turned since the model stood still: negative on the way back. */
  const turned = useRef(0)
  const move = useEffectEvent(turn)

  useEffect(() => {
    if (on) {
      const spinning = window.setInterval(() => {
        turned.current += STEP
        move(STEP)
      }, 50)
      return () => window.clearInterval(spinning)
    }

    let frame = 0
    const back = () => {
      const step = turned.current * BACK
      turned.current -= step
      move(-step)

      if (Math.abs(turned.current) > 0.0005) frame = requestAnimationFrame(back)
    }

    if (turned.current !== 0) frame = requestAnimationFrame(back)
    return () => cancelAnimationFrame(frame)
  }, [on])
}
