import { describe, expect, it } from 'vitest'
import { MAX_GAMES, MAX_ROOMS, openGameStore } from './game-store.ts'

describe('game store', () => {
  it('gives the least recently used game way when full', () => {
    let at = 0
    const store = openGameStore(':memory:', {
      now: () => at,
    })
    const ids: string[] = []

    for (let index = 0; index < MAX_GAMES; index++) {
      at = index
      ids.push(store.create('{}'))
    }

    at = MAX_GAMES
    const late = store.create('{}')

    // A full store makes room instead of refusing the save.
    expect(store.read(ids[0]!)).toBeNull()
    expect(store.read(ids[1]!)).toBe('{}')
    expect(store.read(late)).toBe('{}')
    store.close()
  })

  it('gives the least recently used room way when full', () => {
    let at = 0
    const store = openGameStore(':memory:', {
      now: () => at,
    })

    for (let index = 0; index < MAX_ROOMS; index++) {
      at = index
      store.saveRoom(`room-${index}`, '{}')
    }

    at = MAX_ROOMS
    store.saveRoom('room-new', '{}')

    expect(store.loadRoom('room-0')).toBeNull()
    expect(store.loadRoom('room-1')).toBe('{}')
    expect(store.loadRoom('room-new')).toBe('{}')
    store.close()
  })
})
