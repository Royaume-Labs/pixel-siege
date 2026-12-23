import { useEffect, useRef, useState } from 'react'
import { Game } from './game/core/game.js'
import { Hud } from './ui/screens/hud.jsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.js'

/** Two random words of letters and digits: the world, then its details. */
function randomSeed() {
  const word = () =>
    Math.random().toString(36).slice(2, 7).toUpperCase().padEnd(5, '0')
  return `${word()}-${word()}`
}

export function App() {
  const canvasRef = useRef(null)
  const [map, setMap] = useState('')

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
      overview: params.has('overview'),
      // `?hour=22&weather=storm` freeze the sky.
      sky: {
        hour: params.has('hour') ? Number(params.get('hour')) : undefined,
        weather: params.get('weather') ?? undefined,
      },
    })
    const handleResize = () =>
      game.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    game.start()
    // No menu screen exists yet: the app opens directly on a run so the
    // rendered scene and the player character are live. Replace with the
    // menu screen task when it lands.
    game.startRun()
    if (import.meta.env.DEV) {
      // Dev-only handle read by the in-engine character verification tool
      // (tools/character/verify-character-in-engine.mjs). The production
      // build drops the branch.
      window.__pixelSiegeGame = game
    }
    const biome = game.world.layout?.biome.name ?? ''
    setMap(`${biome} · seed ${seed}`)

    return () => {
      window.removeEventListener('resize', handleResize)
      if (import.meta.env.DEV && window.__pixelSiegeGame === game) {
        delete window.__pixelSiegeGame
      }
      game.dispose()
    }
  }, [])

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      <div className="app-seed">{map}</div>
      {/* Placeholder data until the game-facing HUD bridge publishes snapshots. */}
      <Hud snapshot={HUD_PLACEHOLDER_SNAPSHOT} />
    </>
  )
}
