import { describe, expect, it, vi } from "vitest"

import { mapSoundOf } from "@/game/systems/audio/map-sounds"
import { MAP_ID, SPAWN } from "@/game/world/royaume/config"
import { PLACED } from "@/game/world/royaume/models"

const sound = mapSoundOf(MAP_ID)

interface FakeSource {
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
}

/** A Web Audio that sounds nothing: every node remembers what it is plugged to. */
const fakeContext = () => {
  const links: [object, object][] = []
  const sources: FakeSource[] = []
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    setTargetAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
    cancelScheduledValues: vi.fn(),
  })
  const node = (more: Record<string, unknown> = {}) => {
    const self: Record<string, unknown> = { ...more, disconnect: vi.fn() }
    self.connect = (to: object) => {
      links.push([self, to])
      return to
    }
    return self
  }
  const rate = 48000
  const device = {
    currentTime: 0,
    sampleRate: rate,
    state: "suspended",
    destination: { destination: true },
    createGain: () => node({ gain: param() }),
    createDynamicsCompressor: () => node({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }),
    createStereoPanner: () => node({ pan: param() }),
    createBiquadFilter: () => node({ type: "", frequency: param(), Q: param() }),
    createConvolver: () => node({ buffer: null }),
    createBufferSource: () => {
      const start = vi.fn()
      const stop = vi.fn()
      sources.push({ start, stop })
      return node({ buffer: null, loop: false, playbackRate: param(), onended: null, start, stop })
    },
    createBuffer: (channels: number, length: number) => ({
      length,
      duration: length / rate,
      copyToChannel: vi.fn(),
      getChannelData: () => new Float32Array(length),
    }),
  }
  const bus = { bus: "ambience" }

  // The device is a stand-in for the one of the browser: taken as such, once, here.
  return {
    links,
    sources,
    destination: device.destination,
    context: device as unknown as BaseAudioContext,
    bus: bus as unknown as AudioNode,
  }
}

describe("the sound of Operation Royaume", () => {
  it("is the map's alone: a map nobody gave a sound has none", () => {
    expect(sound).not.toBeNull()
    expect(mapSoundOf("bare")).toBeNull()
  })

  it("knows what a foot and a shot meet: paving and tarmac are stone, the floor of a house is wood, the clearing is grass", () => {
    const homes = PLACED.find((p) => p.model === "city-homes-a")
    const diner = PLACED.find((p) => p.model === "city-diner")
    if (!sound || !homes || !diner) throw new Error("The map lost its houses")

    expect(sound.materialAt(-32, 0, 178)).toBe("stone")
    expect(sound.materialAt(150, 10, 13)).toBe("stone")
    expect(sound.materialAt(SPAWN.x + 40, 0, SPAWN.z)).toBe("grass")
    expect(sound.materialAt(homes.x, homes.y, homes.z)).toBe("wood")
    expect(sound.materialAt(diner.x, diner.y, diner.z)).toBe("stone")
    // Above the street is the floor of a house: a foot up there treads wood.
    expect(sound.materialAt(150, 13, 13)).toBe("wood")
  })

  it("sounds through the bus of the game on the context of the game, and never opens a context of its own", () => {
    if (!sound) throw new Error("The map lost its sound")
    const audio = fakeContext()
    const ear = { x: SPAWN.x, y: 1.64, z: SPAWN.z }
    sound.prepare()
    const kingdom = sound.create({ context: audio.context, output: audio.bus })

    // Nothing sounds before it is started.
    kingdom.update(0.1, ear, 0)
    expect(audio.sources).toHaveLength(0)

    kingdom.start()
    kingdom.update(0.1, ear, 0)
    kingdom.walk(0.5, ear.x, 0, ear.z, true)
    for (let i = 0; i < 40; i++) kingdom.update(0.1, ear, 0)
    kingdom.walk(0.5, ear.x + 0.5, 0, ear.z, true)
    kingdom.play("door", { x: ear.x + 1, y: 0, z: ear.z })
    kingdom.play("gate", { x: ear.x, y: 0, z: ear.z, style: 2 })
    kingdom.play("glass", { x: ear.x + 2, y: 1, z: ear.z })

    // The wind, the voices of what sounds around, and the events struck.
    expect(audio.sources.length).toBeGreaterThan(6)
    expect(audio.sources.every((source) => source.start.mock.calls.length > 0)).toBe(true)
    // Everything reaches the game through its bus: nothing goes to the destination of the device.
    expect(audio.links.some(([, to]) => to === audio.destination)).toBe(false)
    expect(audio.links.filter(([, to]) => to === audio.bus)).toHaveLength(1)

    kingdom.dispose()
    expect(audio.sources.every((source) => source.stop.mock.calls.length > 0)).toBe(true)
  })
})
