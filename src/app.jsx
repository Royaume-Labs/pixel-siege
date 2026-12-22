import { useEffect, useRef } from 'react'
import { attachExploreControls } from './explore-controls.js'
import { Game } from './game/core/game.js'

export function App() {
  const canvasRef = useRef(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const width = window.innerWidth
    const height = window.innerHeight
    // Developer helpers until the menu exists: `?seed=ABC&overview`.
    const params = new URLSearchParams(window.location.search)
    const game = new Game({
      canvas,
      width,
      height,
      seed: params.get('seed') ?? '',
      overview: params.has('overview'),
    })
    const handleResize = () =>
      game.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    game.start()
    // No menu screen exists yet: the app opens directly on a run so the
    // rendered scene and the player character are live. Replace with the
    // menu screen task when it lands.
    game.startRun()
    const detachControls = import.meta.env.DEV
      ? attachExploreControls(game, canvas)
      : null

    return () => {
      detachControls?.()
      window.removeEventListener('resize', handleResize)
      game.dispose()
    }
  }, [])

  return <canvas className="app-canvas" ref={canvasRef} />
}
