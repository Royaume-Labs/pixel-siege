import { describe, expect, it } from "vitest"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import { DEFAULT_SETTINGS } from "@/shared/constants/settings"
import { DEFAULT_SETTINGS as CATALOGUE } from "@/data/settings"
import { fromGame, isBridged, KEY_OF, keyCodeOf, keyNameOf, withSetting } from "@/engine/game/settings-bridge"

describe("the keys as the catalogue names them", () => {
  it("names a key of the game as an AZERTY keyboard prints it, and takes the name back", () => {
    expect(keyNameOf("KeyW", "azerty")).toBe("Z")
    expect(keyNameOf("KeyQ", "azerty")).toBe("A")
    expect(keyNameOf("Semicolon", "azerty")).toBe("M")
    expect(keyNameOf("KeyM", "azerty")).toBe(",")
    expect(keyNameOf("Digit1", "azerty")).toBe("1")
    expect(keyNameOf("Space", "azerty")).toBe("Espace")
    expect(keyNameOf("Mouse0", "azerty")).toBe("Clic gauche")
    expect(keyNameOf("F5", "azerty")).toBe("F5")

    expect(keyCodeOf("Z", "azerty")).toBe("KeyW")
    expect(keyCodeOf("A", "azerty")).toBe("KeyQ")
    expect(keyCodeOf("M", "azerty")).toBe("Semicolon")
    expect(keyCodeOf(",", "azerty")).toBe("KeyM")
    // The digits row prints symbols unshifted.
    expect(keyCodeOf("&", "azerty")).toBe("Digit1")
    expect(keyCodeOf("É", "azerty")).toBe("Digit2")
    expect(keyCodeOf("1", "azerty")).toBe("Digit1")
    expect(keyCodeOf("Espace", "azerty")).toBe("Space")
    expect(keyCodeOf("Maj", "azerty")).toBe("ShiftLeft")
    expect(keyCodeOf("F5", "azerty")).toBe("F5")
  })

  it("names as QWERTY prints under the other dispositions, and no key out of nothing", () => {
    expect(keyNameOf("KeyW", "qwerty")).toBe("W")
    expect(keyNameOf("KeyZ", "arrows")).toBe("Z")
    expect(keyCodeOf("W", "qwerty")).toBe("KeyW")
    expect(keyCodeOf("&", "qwerty")).toBeNull()
    expect(keyCodeOf("", "azerty")).toBeNull()
  })

  it("reads every binding of the catalogue through a line it holds, to an action the game binds", () => {
    for (const [id, action] of Object.entries(KEY_OF)) {
      expect(id in CATALOGUE, id).toBe(true)
      expect(action in DEFAULT_BINDINGS, action).toBe(true)
    }
  })
})

describe("the settings the catalogue and the game share", () => {
  const open = {
    ...DEFAULT_SETTINGS,
    voice: { ...DEFAULT_SETTINGS.voice, enabled: true, mode: "voice-activity" as const },
  }

  it("reads the game's word for each setting it honours", () => {
    const read = fromGame(open)

    expect(read["render.textures"]).toBe("auto")
    expect(read["render.fov"]).toBe(DEFAULT_SETTINGS.display.fov)
    expect(read["voice.chat"]).toBe("open")
    // The default of one stands for the default of the other.
    expect(read["mouse.sensitivity"]).toBe(CATALOGUE["mouse.sensitivity"])
    expect(read["keys.interact"]).toEqual(["F"])
    expect(read["keys.audio"]).toEqual([","])
    expect(fromGame(DEFAULT_SETTINGS)["voice.chat"]).toBe("off")

    expect(isBridged("render.fov")).toBe(true)
    expect(isBridged("keys.forward")).toBe(true)
    // The game holds no region, no melee, no HUD of its own to lay out.
    expect(isBridged("general.region")).toBe(false)
    expect(isBridged("keys.melee")).toBe(false)
    expect(isBridged("hud.preset")).toBe(false)
  })

  it("writes one setting into the game and leaves the others; what the game holds no part of changes nothing", () => {
    const game = withSetting(DEFAULT_SETTINGS, "render.fov", 150, {})

    // The game's range wins: the catalogue reads what it holds.
    expect(game.display.fov).toBe(100)
    expect(game.display.quality).toBe(DEFAULT_SETTINGS.display.quality)
    expect(withSetting(DEFAULT_SETTINGS, "voice.chat", "off", {}).voice.enabled).toBe(false)
    expect(withSetting(DEFAULT_SETTINGS, "a11y.holdToAim", false, {}).controls.toggleAim).toBe(true)
    expect(withSetting(DEFAULT_SETTINGS, "general.region", "eu", {})).toBe(DEFAULT_SETTINGS)
    expect(withSetting(DEFAULT_SETTINGS, "a11y.crosshairColor", "magenta", {}).hud.crosshair).toBe(DEFAULT_SETTINGS.hud.crosshair)
  })

  it("binds the keys a line names, and keeps those of the game where no key could be named", () => {
    expect(withSetting(DEFAULT_SETTINGS, "keys.forward", ["↑"], {}).controls.bindings["move-forward"]).toEqual(["ArrowUp"])
    expect(withSetting(DEFAULT_SETTINGS, "keys.grenade", ["A"], {}).controls.bindings["throw-grenade"]).toEqual(["KeyQ"])
    expect(withSetting(DEFAULT_SETTINGS, "keys.pause", ["A", "A"], {}).controls.bindings["toggle-pause"]).toEqual(["KeyQ"])

    const kept = withSetting(DEFAULT_SETTINGS, "keys.forward", ["&?"], {})
    expect(kept).toBe(DEFAULT_SETTINGS)
    expect(DEFAULT_BINDINGS["move-forward"]).toEqual(["KeyW", "ArrowUp"])
  })
})
