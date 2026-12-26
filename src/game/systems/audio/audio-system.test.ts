import { describe, expect, it, vi } from 'vitest'
import { EventBus } from '../../core/event-bus.ts'
import { Game } from '../../core/game.ts'
import { MATERIALS, SOUNDS } from '../../data/sounds.ts'
import { WEAPONS } from '../../data/weapons.ts'
import { MUSIC } from '../../data/music.ts'
import { ZOMBIES } from '../../data/zombies/index.ts'
import { World } from '../../world/world.ts'
import { AudioSystem, hear, type Scene } from './audio-system.ts'
import type { SoundOutput } from './synth.ts'
import { DEFAULT_SETTINGS } from '../../../shared/constants/settings.ts'

function fakeOutput() {
  return {
    play: vi.fn(),
    queueMusic: vi.fn<SoundOutput['queueMusic']>(() => true),
    setLoop: vi.fn(),
    setMix: vi.fn(),
    setWorldPaused: vi.fn(),
    dispose: vi.fn(),
  } satisfies SoundOutput
}

function scene(): Scene {
  return {
    listener: {
      position: { x: 0, y: 0, z: 0 },
      yaw: 0,
      hp: 100,
      maxHp: 100,
      alive: true,
      feetY: 0,
      movement: { onGround: true, sprinting: false },
    },
    enemies: [],
    sources: [],
    material: () => 'wood',
    biome: 'forest',
    weather: 'clear',
    wind: 0.2,
    fall: 0,
    flash: 0,
    hour: 12,
    water: Infinity,
    train: { distance: Infinity, moving: false },
    aiming: false,
    countdown: null,
    launcherReady: false,
  }
}

function setup() {
  const events = new EventBus()
  const output = fakeOutput()
  const audio = new AudioSystem({ events, output, random: () => 0.5 })
  const played = () => output.play.mock.calls.map(([sound]) => sound)
  return { events, output, audio, played }
}

describe('sound catalogue', () => {
  it('gives every zombie a voice, a bite and a last breath of its own', () => {
    const voices = Object.keys(ZOMBIES).map((kind) =>
      JSON.stringify(SOUNDS[`voice-${kind}`]),
    )
    for (const kind of Object.keys(ZOMBIES)) {
      expect(SOUNDS).toHaveProperty(`attack-${kind}`)
      expect(SOUNDS).toHaveProperty(`death-${kind}`)
    }
    expect(new Set(voices).size).toBe(voices.length)
  })

  it('gives every material a step and an impact', () => {
    for (const material of MATERIALS) {
      expect(SOUNDS).toHaveProperty(`step-${material}`)
      expect(SOUNDS).toHaveProperty(`impact-${material}`)
    }
  })

  it('gives every weapon a shot and a reload', () => {
    for (const { id } of WEAPONS) {
      expect(SOUNDS).toHaveProperty(`shot-${id}`)
      expect(SOUNDS).toHaveProperty(`reload-${id}`)
    }
  })
})

describe('AudioSystem', () => {
  it('chains the bars of a track and starts the next one from its top', () => {
    const { audio, output } = setup()
    const queued = () => output.queueMusic.mock.calls.map(([bar]) => bar)
    audio.music('combat')
    audio.music('combat')
    audio.music('menu')
    audio.music(null)
    expect(queued()).toEqual([
      MUSIC.combat.bars[0],
      MUSIC.combat.bars[1],
      MUSIC.menu.bars[0],
    ])
  })

  it('offers a refused bar again', () => {
    const { audio, output } = setup()
    output.queueMusic.mockReturnValueOnce(false)
    audio.music('calm')
    audio.music('calm')
    expect(output.queueMusic.mock.calls.map(([bar]) => bar)).toEqual([
      MUSIC.calm.bars[0],
      MUSIC.calm.bars[0],
    ])
  })

  it('turns facts into sounds', () => {
    const { events, played } = setup()
    events.emit('weapon-fired', { weaponId: 'rifle' })
    events.emit('player-jumped', {})
    expect(played()).toEqual([SOUNDS['shot-rifle'], SOUNDS.jump])
  })

  it('places the sound of a projectile where it hit', () => {
    const { events, output, audio } = setup()
    audio.update(0.1, scene())
    output.play.mockClear()

    events.emit('weapon-projectile-impacted', { point: { x: 3, y: 0, z: 0 } })

    const [[, gain, pan]] = output.play.mock.calls
    expect(Number.isFinite(gain) && Number.isFinite(pan)).toBe(true)
  })

  it('steps on the material under the feet after a stride', () => {
    const { audio, played } = setup()
    const run = scene()
    audio.update(0.1, run)
    for (let i = 0; i < 30; i++) {
      run.listener.position.x += 0.2
      audio.update(0.05, run)
    }
    expect(played()).toContain(SOUNDS['step-wood'])
  })

  it('fades a sound with distance and places it', () => {
    const { listener } = scene()
    const near = hear(listener, { x: 5, y: 0, z: 0 })
    const far = hear(listener, { x: 50, y: 0, z: 0 })
    expect(near.gain).toBeGreaterThan(far.gain)
    expect(near.pan).toBeGreaterThan(0)
    expect(hear(listener, { x: -5, y: 0, z: 0 }).pan).toBeLessThan(0)
    expect(hear(listener, { x: 500, y: 0, z: 0 }).gain).toBe(0)
  })

  it('keeps the beds of the weather and drops them on reset', () => {
    const { audio, output } = setup()
    audio.update(0.1, { ...scene(), weather: 'rain', fall: 1 })
    expect(output.setLoop).toHaveBeenCalledWith('rain', 1)
    audio.reset()
    expect(output.setLoop).toHaveBeenLastCalledWith('lava', 0)
    expect(output.setLoop).toHaveBeenCalledWith('rain', 0)
  })

  it('unsubscribes when disposed', () => {
    const { events, audio, output, played } = setup()
    audio.dispose()
    events.emit('explosion', { x: 0, y: 0, z: 0 })
    expect(played()).toEqual([])
    expect(output.dispose).toHaveBeenCalled()
  })
})

describe('Game sounds', () => {
  it('sounds a run and follows the volumes of the player', () => {
    const output = fakeOutput()
    const game = new Game({
      loop: { start: vi.fn(), stop: vi.fn() },
      world: new World(),
      sound: output,
    })
    const audio = { ...DEFAULT_SETTINGS.audio, master: 10 }
    game.applySettings({ ...DEFAULT_SETTINGS, audio })
    expect(output.setMix).toHaveBeenCalledWith(audio)
    game.startRun()
    game.update(0.05)
    game.pause()
    expect(output.setWorldPaused).toHaveBeenLastCalledWith(true)
    expect(output.play).toHaveBeenCalledWith(
      SOUNDS.pause,
      expect.any(Number),
      0,
      expect.any(Number),
    )
    game.dispose()
    expect(output.dispose).toHaveBeenCalled()
  })
})
