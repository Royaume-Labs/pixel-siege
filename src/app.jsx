import { useEffect, useRef, useState } from 'react'
import { CORE_EVENTS, GAME_STATES } from './game/core/constants.js'
import { Game } from './game/core/game.js'
import { Hud } from './ui/screens/hud.jsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.js'
import { MissileTargeting } from './ui/screens/missile-targeting.jsx'

/** Two random words of letters and digits: the world, then its details. */
function randomSeed() {
  const word = () =>
    Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0')
  return `${word()}-${word()}`
}

/** The placeholder snapshot with what the run publishes laid over it. */
function withLive(snapshot, live) {
  if (!live) return snapshot
  const { heading, position, health, dead, launcher, weapons } = live
  return {
    ...snapshot,
    heading,
    position,
    dead,
    launcher,
    weapons,
    vitals: { ...snapshot.vitals, health },
  }
}

export function App() {
  const canvasRef = useRef(null)
  const gameRef = useRef(null)
  const [map, setMap] = useState('')
  const [live, setLive] = useState(null)
  const [targeting, setTargeting] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const width = window.innerWidth
    const height = window.innerHeight
    // Developer helpers until the menu exists: `?seed=ABC&overview`.
    const params = new URLSearchParams(window.location.search)
    const seed = params.get('seed') || randomSeed()
    const game = new Game({
      canvas,
      width,
      height,
      seed,
      // Playtest loadout until pickups exist: two guns and the melee weapon.
      loadout: ['rifle', 'shotgun', 'axe'],
      overview: params.has('overview'),
      // `?hour=22&weather=storm` freeze the sky.
      sky: {
        hour: params.has('hour') ? Number(params.get('hour')) : undefined,
        weather: params.get('weather') ?? undefined,
      },
    })
    gameRef.current = game
    const unsubscribe = [
      game.events.on(CORE_EVENTS.HUD_UPDATED, setLive),
      game.events.on(CORE_EVENTS.GAME_STATE_CHANGED, ({ state }) =>
        setTargeting(state === GAME_STATES.TARGETING),
      ),
    ]
    const handleResize = () =>
      game.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    game.start()
    // No menu screen exists yet: the app opens directly on a run so the
    // rendered scene and the player character are live. Replace with the
    // menu screen task when it lands.
    game.startRun()
    const biome = game.world.layout?.biome.name ?? ''
    setMap(`${biome} · seed ${seed}`)

    return () => {
      window.removeEventListener('resize', handleResize)
      for (const off of unsubscribe) off()
      game.dispose()
    }
  }, [])

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      <div className="app-seed">{map}</div>
      {/* Placeholder data for what the game does not publish yet. */}
      <Hud snapshot={withLive(HUD_PLACEHOLDER_SNAPSHOT, live)} />
      {targeting && live && (
        <MissileTargeting
          limit={live.mapLimit}
          position={live.position}
          onFire={(target) => gameRef.current.closeTargeting(target)}
          onCancel={() => gameRef.current.closeTargeting()}
        />
      )}
    </>
  )
}
