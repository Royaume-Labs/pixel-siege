import { useEffect } from 'react'
import { Game } from './game/core/game.js'
import { PlaceholderScreen } from './ui/screens/placeholder-screen.jsx'

export function App() {
  useEffect(() => {
    const game = new Game()
    game.start()

    return () => {
      game.dispose()
    }
  }, [])

  return <PlaceholderScreen />
}
