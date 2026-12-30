import { describe, expect, it, vi } from "vitest"
import { EventBus } from "@/game/core/event-bus"
import { Game } from "@/game/core/game"
import { MATERIALS, SOUNDS } from "@/game/data/sounds"
import { WEAPONS } from "@/game/data/weapons"
import { MUSIC } from "@/game/data/music"
import { ZOMBIES } from "@/game/data/zombies/index"
import { World } from "@/game/world/world"
import { AudioSystem, hear, type Scene } from "@/game/systems/audio/audio-system"
import type { SoundOutput } from "@/game/systems/audio/synth"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { buildWeaponDefinition } from "@/game/weapons/weapon-arsenal"
import { shotSound } from "@/game/weapons/attachment-sounds"
import { WeaponRuntime } from "@/game/weapons/weapon-runtime"

function fakeOutput() {
  return {
    play: vi.fn(),
    queueMusic: vi.fn<SoundOutput["queueMusic"]>(() => true),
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
    material: () => "wood",
    hour: 12,
    aiming: false,
    countdown: null,
  }
}

function setup() {
  const events = new EventBus()
  const output = fakeOutput()
  const audio = new AudioSystem({
    events,
    output,
    random: () => 0.5,
  })
  const played = () => output.play.mock.calls.map(([sound]) => sound)
  return { events, output, audio, played }
}

describe("sound catalogue", () => {
  it("gives every zombie a voice, a bite and a last breath of its own", () => {
    const voices = Object.keys(ZOMBIES).map((kind) => JSON.stringify(SOUNDS[`voice-${kind}`]))

    for (const kind of Object.keys(ZOMBIES)) {
      expect(SOUNDS).toHaveProperty(`attack-${kind}`)
      expect(SOUNDS).toHaveProperty(`death-${kind}`)
    }

    expect(new Set(voices).size).toBe(voices.length)
  })

  it("gives every material a step and an impact", () => {
    for (const material of MATERIALS) {
      expect(SOUNDS).toHaveProperty(`step-${material}`)
      expect(SOUNDS).toHaveProperty(`impact-${material}`)
    }
  })

  it("gives every weapon a shot and a reload", () => {
    for (const { id } of WEAPONS) {
      expect(SOUNDS).toHaveProperty(`shot-${id}`)
      expect(SOUNDS).toHaveProperty(`reload-${id}`)
    }
  })
})

describe("AudioSystem", () => {
  it("chains the bars of a track and starts the next one from its top", () => {
    const { audio, output } = setup()
    const queued = () => output.queueMusic.mock.calls.map(([bar]) => bar)
    audio.music("combat")
    audio.music("combat")
    audio.music("menu")
    audio.music(null)
    expect(queued()).toEqual([MUSIC.combat.bars[0], MUSIC.combat.bars[1], MUSIC.menu.bars[0]])
  })

  it("offers a refused bar again", () => {
    const { audio, output } = setup()
    output.queueMusic.mockReturnValueOnce(false)
    audio.music("calm")
    audio.music("calm")
    expect(output.queueMusic.mock.calls.map(([bar]) => bar)).toEqual([MUSIC.calm.bars[0], MUSIC.calm.bars[0]])
  })

  it("turns facts into sounds", () => {
    const { events, played } = setup()
    events.emit("weapon-fired", { weaponId: "rifle" })
    events.emit("player-jumped", {})
    expect(played()).toEqual([SOUNDS["shot-rifle"], SOUNDS.jump])
  })

  it("sounds a weapon as what it carries makes it: the shot of a suppressed rifle through a low-pass, its reload its own", () => {
    const { events, played } = setup()
    const rifle = new WeaponRuntime({ definition: buildWeaponDefinition(WEAPONS.find(({ id }) => id === "rifle")!) })
    const holder = {
      weaponry: { current: rifle },
    }

    rifle.attachments = { muzzle: "suppressor" }
    events.emit("weapon-fired", { weaponId: "rifle", player: holder })
    events.emit("weapon-reload-started", { weaponId: "rifle", player: holder })
    expect(played()).toEqual([shotSound("rifle", { muzzle: "suppressor" }), SOUNDS["reload-rifle"]])
    expect(played()[0]).not.toBe(SOUNDS["shot-rifle"])

    // The weapon's own sounds again once the suppressor comes off.
    rifle.attachments = {}
    events.emit("weapon-fired", { weaponId: "rifle", player: holder })
    expect(played()[2]).toBe(SOUNDS["shot-rifle"])
  })

  it("places the sound of a projectile where it hit", () => {
    const { events, output, audio } = setup()
    audio.update(0.1, scene())
    output.play.mockClear()

    events.emit("weapon-projectile-impacted", {
      point: { x: 3, y: 0, z: 0 },
    })

    const [[, gain, pan]] = output.play.mock.calls
    expect(Number.isFinite(gain) && Number.isFinite(pan)).toBe(true)
  })

  it("steps on the material under the feet after a stride", () => {
    const { audio, played } = setup()
    const run = scene()
    audio.update(0.1, run)

    for (let i = 0; i < 30; i++) {
      run.listener.position.x += 0.2
      audio.update(0.05, run)
    }

    expect(played()).toContain(SOUNDS["step-wood"])
  })

  it("fades a sound with distance and places it", () => {
    const { listener } = scene()
    const near = hear(listener, { x: 5, y: 0, z: 0 })
    const far = hear(listener, { x: 50, y: 0, z: 0 })
    expect(near.gain).toBeGreaterThan(far.gain)
    expect(near.pan).toBeGreaterThan(0)
    expect(hear(listener, { x: -5, y: 0, z: 0 }).pan).toBeLessThan(0)
    expect(hear(listener, { x: 500, y: 0, z: 0 }).gain).toBe(0)
  })

  it("blows a steady wind until the reset", () => {
    const { audio, output } = setup()
    audio.update(0.1, scene())
    expect(output.setLoop).toHaveBeenCalledWith("wind", expect.any(Number))
    audio.reset()
    expect(output.setLoop).toHaveBeenCalledWith("wind", 0)
  })

  it("unsubscribes when disposed", () => {
    const { events, audio, output, played } = setup()
    audio.dispose()
    events.emit("explosion", { x: 0, y: 0, z: 0 })
    expect(played()).toEqual([])
    expect(output.dispose).toHaveBeenCalled()
  })
})

describe("Game sounds", () => {
  it("sounds a run and follows the volumes of the player", () => {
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
    expect(output.play).toHaveBeenCalledWith(SOUNDS.pause, expect.any(Number), 0, expect.any(Number))
    game.dispose()
    expect(output.dispose).toHaveBeenCalled()
  })
})
