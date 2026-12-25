import { describe, expect, it } from 'vitest'
import { parseSavedGame } from '../../../shared/types/saved-game.ts'
import { EventBus } from '../../core/event-bus.ts'
import { Player } from '../../entities/player/player.ts'
import { createWeaponRegistry } from '../../weapons/weapon-arsenal.ts'
import { kitOf, sentKit } from './kit.ts'
import { playerRow, remotePlayer } from './rows.ts'

describe('the kit of another player', () => {
  it('travels with their pose', () => {
    const registry = createWeaponRegistry()
    const player = new Player({ id: 1, events: new EventBus() })
    player.weaponry.giveWeapon(registry, 'rifle')
    player.addGuard(30)

    const kit = sentKit(remotePlayer(1, playerRow(player)))

    expect(kit).toEqual(kitOf(player))
    expect(kit!.weapons.map(({ id }) => id)).toContain('rifle')
    registry.dispose()
  })

  it('is kept by a save with the ruins', () => {
    const game = {
      seed: 'A',
      difficulty: 'normal',
      wave: 2,
      score: 10,
      spent: 0,
      weapons: [],
      mods: [],
      guard: 0,
      streak: { count: 0, charges: [] },
      guests: [{ weapons: [], mods: [], guard: 5 }],
      blasts: [[1, 0, 2, 8, 0]],
    }

    expect(parseSavedGame(game)).toEqual(game)
    expect(parseSavedGame({ ...game, blasts: [[1]] })).toBeNull()
  })
})
