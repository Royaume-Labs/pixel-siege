import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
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

  it('keeps the maintenance switch across restarts', () => {
    const folder = mkdtempSync(join(tmpdir(), 'pixel-siege-'))
    const store = openGameStore(join(folder, 'games.sqlite'))

    expect(store.maintenance()).toBe(false)
    store.setMaintenance(true)
    store.close()

    const reopened = openGameStore(join(folder, 'games.sqlite'))
    expect(reopened.maintenance()).toBe(true)
    reopened.close()
    rmSync(folder, { recursive: true })
  })

  it('counts the kills and the runs of every player', () => {
    const store = openGameStore(':memory:')

    store.recordKills('discord:1', 'zombie-standard', 7)
    store.recordKills('discord:1', 'zombie-standard', 3)
    store.recordKills('discord:1', 'zombie-runner', 5)
    store.recordKills('discord:2', 'zombie-standard', 5)
    store.recordRun('discord:1', 40, false)
    store.recordRun('discord:1', 50, true)
    store.recordRun('discord:2', 99, false)

    expect(store.telemetryTotals()).toEqual({ players: 2, runs: 3, victories: 1, kills: 20 })
    expect(store.topKills(2)).toEqual([
      { player: 'discord:1', kills: 15 },
      { player: 'discord:2', kills: 5 },
    ])
    expect(store.topWaves(2)).toEqual([
      { player: 'discord:2', wave: 99 },
      { player: 'discord:1', wave: 50 },
    ])
    expect(store.topVictories(1)).toEqual([{ player: 'discord:1', victories: 1 }])
    expect(store.playerCounters('discord:1')).toEqual({ kills: 15, runs: 2, victories: 1, bestWave: 50 })
    store.close()
  })
})
