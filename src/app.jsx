import { useEffect, useRef } from 'react'
import { Game } from './game/core/game.js'
import { Hud } from './ui/screens/hud.jsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.js'

export function App() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const width = window.innerWidth
    const height = window.innerHeight
    const game = new Game({ canvas, width, height })
    const handleResize = () =>
      game.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    game.start()
    // No menu screen exists yet: the app opens directly on a run so the
    // rendered scene and the player character are live. Replace with the
    // menu screen task when it lands.
    game.startRun()

    return () => {
      window.removeEventListener('resize', handleResize)
      game.dispose()
    }
  }, [])

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      {/* Placeholder data until the game-facing HUD bridge publishes snapshots. */}
      <Hud snapshot={HUD_PLACEHOLDER_SNAPSHOT} />
    </>
  )
}
