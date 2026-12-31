import type { VoiceState } from "@/ui/hooks/use-voice"

export interface VoiceStatusProps {
  state: Readonly<VoiceState>
  /** On in the settings: `off` then only waits for the microphone to be asked for. */
  enabled: boolean
  pushToTalk: boolean
  /** Names of the bound keys. */
  talkKey: string
  toggleKey: string
  playerName: (seat: number) => string
}

/** What the voice chat is doing, one line each, in French. */
export const voiceStatusLines = ({ state, enabled, pushToTalk, talkKey, toggleKey, playerName }: VoiceStatusProps): string[] => {
  const talk = `${talkKey} : PARLER`
  const retry = pushToTalk ? ` · ${talkKey} POUR RÉESSAYER` : ""
  const lines: Record<VoiceState["status"], string> = {
    off: enabled ? (pushToTalk ? talk : "MICRO OUVERT AU LANCEMENT DE LA PARTIE") : `VOCAL COUPÉ · ${toggleKey} POUR OUVRIR`,
    starting: "MICRO…",
    refused: `MICRO REFUSÉ · AUTORISEZ-LE DANS LE NAVIGATEUR${retry}`,
    failed: `MICRO INDISPONIBLE${retry}`,
    on: state.talking ? "VOUS PARLEZ" : pushToTalk ? talk : "MICRO OUVERT : PARLEZ",
  }

  return [lines[state.status], ...state.speakers.map((seat) => `${playerName(seat)} parle`)]
}
