/*
 * Developer controls to walk a generated map. Temporary: delete this file when
 * the input system of the player task (pull request 119) lands.
 *
 * Click to capture the mouse, ZQSD or WASD to walk, Shift to go four times
 * faster, Space to jump, Escape to release the mouse.
 */

const LOOK_SPEED = 0.0025
const MAX_PITCH = 1.2
const WALK_SPEED = 6.4
const SPRINT_EXTRA = 3

export function attachExploreControls(game, canvas) {
  const held = new Set()
  const axis = (plus, minus) => Number(held.has(plus)) - Number(held.has(minus))

  const onKey = (event) => {
    if (event.type === 'keydown') held.add(event.code)
    else held.delete(event.code)
    if (event.code === 'Space') event.preventDefault()
  }
  const onClick = () => canvas.requestPointerLock()
  const onMove = (event) => {
    const { player } = game
    if (!player || document.pointerLockElement !== canvas) return
    player.yaw -= event.movementX * LOOK_SPEED
    player.pitch = Math.max(
      -MAX_PITCH,
      Math.min(MAX_PITCH, player.pitch - event.movementY * LOOK_SPEED),
    )
  }
  const onBlur = () => held.clear()

  let previous = performance.now()
  let frame = requestAnimationFrame(function step(now) {
    const dt = Math.min((now - previous) / 1000, 0.05)
    previous = now
    const { player } = game
    if (player) {
      const x = axis('KeyD', 'KeyA')
      const z = axis('KeyW', 'KeyS')
      player.moveIntent.x = x
      player.moveIntent.z = z
      if (held.has('Space')) player.jumpIntent = true
      if ((x || z) && (held.has('ShiftLeft') || held.has('ShiftRight'))) {
        const sin = Math.sin(player.yaw)
        const cos = Math.cos(player.yaw)
        const step =
          (WALK_SPEED * SPRINT_EXTRA * dt) / Math.max(1, Math.hypot(x, z))
        player.position.x += (x * cos - z * sin) * step
        player.position.z += (-x * sin - z * cos) * step
      }
    }
    frame = requestAnimationFrame(step)
  })

  window.addEventListener('keydown', onKey)
  window.addEventListener('keyup', onKey)
  window.addEventListener('blur', onBlur)
  window.addEventListener('mousemove', onMove)
  canvas.addEventListener('click', onClick)

  return () => {
    cancelAnimationFrame(frame)
    window.removeEventListener('keydown', onKey)
    window.removeEventListener('keyup', onKey)
    window.removeEventListener('blur', onBlur)
    window.removeEventListener('mousemove', onMove)
    canvas.removeEventListener('click', onClick)
  }
}
