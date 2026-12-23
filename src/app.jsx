import { useEffect, useRef, useState } from 'react'
import { Game } from './game/core/game.js'
import { Hud } from './ui/screens/hud.jsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.js'
import { MenuScreen } from './ui/screens/menu-screen.jsx'

export function App() {
  const canvasRef = useRef(null)
  const gameRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const width = window.innerWidth
    const height = window.innerHeight
    const game = new Game({ canvas, width, height })
    const handleResize = () =>
      game.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    game.start()
    gameRef.current = game

    return () => {
      window.removeEventListener('resize', handleResize)
      game.dispose()
    }
  }, [])

  // The game has no difficulty runtime yet: only the seed reaches it.
  function handlePlay({ seed }) {
    gameRef.current.startRun(seed)
    setPlaying(true)
  }

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      {/* Placeholder data until the game-facing HUD bridge publishes snapshots. */}
      {playing ? (
        <Hud snapshot={HUD_PLACEHOLDER_SNAPSHOT} />
      ) : (
        <MenuScreen onPlay={handlePlay} />
      )}
    </>
  )
}
