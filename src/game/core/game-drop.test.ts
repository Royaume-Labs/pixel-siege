import { describe, expect, it } from 'vitest'

import { DROP } from '../data/drop.ts'
import { MAIN_SLOT } from '../components/player/weaponry.ts'
import { KingdomMap } from '../world/royaume/kingdom-map.ts'
import { World } from '../world/world.ts'
import { Game } from './game.ts'

function kingdomRun(skippable: boolean) {
  const game = new Game({
    world: new World({ generator: new KingdomMap() }),
  })
  game.startRun('kingdom', { drop: { skippable } })
  game.startWaves()
  return game
}

function advance(game: Game, seconds: number) {
  for (let t = 0; t < seconds; t += 0.05) game.update(0.05)
}

describe('arrival in a run', () => {
  it('starts with an assault rifle in hand and a pistol', () => {
    const { weaponry } = kingdomRun(false).player!
    expect(weaponry.weapons.map((weapon) => weapon?.id)).toEqual([
      'rifle',
      'pistol',
    ])
    expect(weaponry.curW).toBe(MAIN_SLOT)
  })

  it('holds the first wave until the player has landed', () => {
    const game = kingdomRun(false)
    advance(game, DROP.opening.first + DROP.solo.autoJump)
    expect(game.progression!.phase).toBe('idle')
    expect(game.player!.position.y).toBeGreaterThan(50)
    advance(
      game,
      DROP.freefall + DROP.canopy + DROP.wavesAfter + DROP.standUp + 4,
    )
    expect(game.progression!.phase).not.toBe('idle')
    expect(game.player!.position.y).toBeLessThan(5)
    expect(game.player!.isFirstPersonView()).toBe(true)
  })

  it('cannot be skipped the first time', () => {
    const game = kingdomRun(false)
    game.skipDrop()
    advance(game, 1)
    expect(game.progression!.phase).toBe('idle')
  })

  it('starts the waves at once when skipped', () => {
    const game = kingdomRun(true)
    game.skipDrop()
    advance(game, 0.2)
    expect(game.progression!.phase).not.toBe('idle')
    expect(game.player!.position.y).toBeLessThan(5)
  })
})
