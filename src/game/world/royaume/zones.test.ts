import { expect, test } from 'vitest'

import { zoneAt } from '@/game/world/royaume/zones'

test('names the quarter the player stands in', () => {
  expect(zoneAt(0, 0).name).toBe('Place du Lion')
  expect(zoneAt(0, -475).name).toBe('Château royal')
  expect(zoneAt(0, 200).name).toBe('Centre-ville')
  expect(zoneAt(1500, 0).name).toBe('Lisière')
})
