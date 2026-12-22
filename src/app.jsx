import { useEffect, useRef } from 'react'
import { Game } from './game/core/game.js'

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
    if (import.meta.env.DEV) {
      // Dev-only handle read by the in-engine character verification tool
      // (tools/character/verify-character-in-engine.mjs). The production
      // build drops the branch.
      window.__pixelSiegeGame = game
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      if (import.meta.env.DEV && window.__pixelSiegeGame === game) {
        delete window.__pixelSiegeGame
      }
      game.dispose()
    }
  }, [])

  return <canvas className="app-canvas" ref={canvasRef} />
}
