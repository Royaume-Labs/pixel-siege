import { describe, expect, it } from "vitest"
import type { VoiceState } from "@/ui/hooks/use-voice"
import { talkHintOptions, talkHints } from "@/ui/components/talk-hints-keys"
import { voiceStatusLines } from "@/ui/components/voice-status-lines"

const keys = { chatKey: "T", talkKey: "B", toggleKey: "N" }

describe("talkHints", () => {
  it("names the chat and the voice keys as bound", () => {
    expect(talkHints({ ...keys, chatEnabled: true, voiceEnabled: true, pushToTalk: true })).toEqual([
      { keys: "T", label: "Tchat" },
      { keys: "B", label: "Parler" },
    ])
    expect(talkHints({ ...keys, chatKey: "Y", talkKey: "F1", chatEnabled: true, voiceEnabled: true, pushToTalk: true })).toEqual([
      { keys: "Y", label: "Tchat" },
      { keys: "F1", label: "Parler" },
    ])
  })

  it("names the key that opens the voice when it is cut, and nothing to hold with detection", () => {
    expect(talkHints({ ...keys, chatEnabled: true, voiceEnabled: false, pushToTalk: true })).toEqual([
      { keys: "T", label: "Tchat" },
      { keys: "N", label: "Vocal" },
    ])
    expect(talkHints({ ...keys, chatEnabled: false, voiceEnabled: true, pushToTalk: false })).toEqual([])
  })

  it("reads the bindings of the settings", () => {
    const settings = {
      chat: { enabled: true },
      voice: { enabled: true, mode: "push-to-talk" },
      controls: {
        bindings: {
          "open-chat": ["KeyY"],
          "push-to-talk": ["KeyU", "KeyB"],
          "toggle-voice": ["KeyN"],
        },
      },
    }

    expect(talkHints(talkHintOptions(settings, (codes) => codes[0].slice(3)))).toEqual([
      { keys: "Y", label: "Tchat" },
      { keys: "U", label: "Parler" },
    ])
  })
})

describe("voiceStatusLines", () => {
  const name = (seat: number) => `Joueur ${seat + 1}`
  const lines = (state: VoiceState, enabled = true, pushToTalk = true) => voiceStatusLines({ state, enabled, pushToTalk, ...keys, playerName: name })

  it("says how to talk and who is heard", () => {
    const state: VoiceState = {
      status: "on",
      talking: false,
      speakers: [1],
    }
    expect(lines(state)).toEqual(["B : PARLER", "Joueur 2 parle"])
    expect(lines({ ...state, talking: true })).toEqual(["VOUS PARLEZ", "Joueur 2 parle"])
    expect(
      lines(
        {
          ...state,
          speakers: [],
        },
        true,
        false,
      ),
    ).toEqual(["MICRO OUVERT : PARLEZ"])
  })

  it("says how to open the voice when it is cut", () => {
    expect(
      lines(
        {
          status: "off",
          talking: false,
          speakers: [],
        },
        false,
      ),
    ).toEqual(["VOCAL COUPÉ · N POUR OUVRIR"])
    expect(
      lines({
        status: "off",
        talking: false,
        speakers: [],
      }),
    ).toEqual(["B : PARLER"])
    expect(
      lines(
        {
          status: "off",
          talking: false,
          speakers: [],
        },
        true,
        false,
      ),
    ).toEqual(["MICRO OUVERT AU LANCEMENT DE LA PARTIE"])
  })

  it("shows a refused microphone and how to try again", () => {
    const state: VoiceState = {
      status: "refused",
      talking: false,
      speakers: [],
    }
    expect(lines(state)).toEqual(["MICRO REFUSÉ · AUTORISEZ-LE DANS LE NAVIGATEUR · B POUR RÉESSAYER"])
    expect(lines({ ...state, status: "failed" })).toEqual(["MICRO INDISPONIBLE · B POUR RÉESSAYER"])
    expect(lines(state, true, false)).toEqual(["MICRO REFUSÉ · AUTORISEZ-LE DANS LE NAVIGATEUR"])
  })
})
