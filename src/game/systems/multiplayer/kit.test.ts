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

  it('is kept by a save with its guests', () => {
    const game = {
      seed: 'A',
      difficulty: 'normal',
      wave: 2,
      score: 10,
      spent: 0,
      weapons: [],
      mods: [],
      guard: 0,
      guests: [
        {
          weapons: [],
          mods: [],
          guard: 5,
        },
      ],
    }

    expect(parseSavedGame(game)).toEqual(game)
  })
})
