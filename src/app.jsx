import { useEffect, useRef, useState } from 'react'
import { Game } from './game/core/game.js'
import { DIFFICULTIES } from './game/data/difficulties.js'
import { WEAPONS } from './game/data/weapons.js'
import { Hud } from './ui/screens/hud.jsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.js'
import { MenuScreen } from './ui/screens/menu-screen.jsx'

// Plain values for the menu: the UI never imports game data itself.
const MENU_DIFFICULTIES = Object.values(DIFFICULTIES).map((difficulty) => ({
  id: difficulty.id,
  label: difficulty.label,
  weapons: difficulty.start.map(
    (id) => WEAPONS.find((weapon) => weapon.id === id).name,
  ),
  count: difficulty.count,
  health: difficulty.hp,
  damage: difficulty.dmg,
  loot: difficulty.loot,
  score: difficulty.scoreMul,
}))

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
        <MenuScreen difficulties={MENU_DIFFICULTIES} onPlay={handlePlay} />
      )}
    </>
  )
}
