import { expect, test } from 'vitest'

import { zoneAt } from './zones.ts'

test('names the quarter the player stands in', () => {
  expect(zoneAt(0, 0).name).toBe('Place du Lion')
  expect(zoneAt(0, -290).name).toBe('Château')
  expect(zoneAt(0, 200).name).toBe('Centre-ville')
  expect(zoneAt(1500, 0).name).toBe('Lisière')
})
