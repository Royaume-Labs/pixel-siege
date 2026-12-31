/* The microphone and the speakers of the browser. */
import { iceServersFrom, STUN_SERVER } from "@/ui/voice/ice-servers"
import type { Speaker } from "@/ui/voice/voice-chat"

/** Seconds over which a level moves, so that it never clicks. */
const SMOOTHING = 0.05
/** Where the server says which STUN and TURN servers to use. */
export const WEBRTC_ENDPOINT = "/api/webrtc"

/** Asked once: the list does not change while the page is open. */
let asked: Promise<RTCIceServer[]> | null = null

/** The servers the server names, STUN alone when it answers nothing usable. */
export const iceServers = (): Promise<RTCIceServer[]> => {
  asked ??= fetch(WEBRTC_ENDPOINT, { signal: AbortSignal.timeout(5000) })
    .then((answer) => (answer.ok ? answer.json() : null))
    .then(iceServersFrom)
    .catch(() => {
      // Asked again next time: the server may have been unreachable.
      asked = null
      return [STUN_SERVER]
    })
  return asked
}

export interface BrowserAudio {
  stream: MediaStream
  createPeer(): RTCPeerConnection
  createSpeaker(stream: MediaStream): Speaker
  /** Own voice: silent unless `talking`, scaled by `gain` (1 is as is). */
  speak(talking: boolean, gain: number): void
  /** Loudness of the microphone after its gain, 0 to 100. */
  level(): number
  close(): void
}

const PROCESSING = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }

/**
 * Asks the browser for the microphone called `name`, the system default when
 * empty or unplugged. Kept by name: device ids can change between visits.
 */
export const openMicrophone = async (name: string) => {
  const { mediaDevices } = navigator
  const stream = await mediaDevices.getUserMedia({ audio: PROCESSING })

  if (!name || stream.getAudioTracks()[0].label === name) return stream
  // Names are only listed once a microphone is allowed.
  const device = (await mediaDevices.enumerateDevices()).find(({ kind, label }) => kind === "audioinput" && label === name)

  if (!device) return stream

  for (const track of stream.getTracks()) track.stop()

  return mediaDevices.getUserMedia({
    audio: {
      ...PROCESSING,
      deviceId: { exact: device.deviceId },
    },
  })
}

/** Reads the loudness of what goes through `source`, 0 to 100. */
export const createMeter = (source: AudioNode) => {
  const meter = source.context.createAnalyser()
  source.connect(meter)
  const samples = new Float32Array(meter.fftSize)
  return () => {
    meter.getFloatTimeDomainData(samples)
    return loudness(samples)
  }
}

export const openBrowserAudio = async (name: string, servers: RTCIceServer[]): Promise<BrowserAudio> => {
  const microphone = await openMicrophone(name)

  const context = new AudioContext()
  void context.resume()
  const input = context.createGain()
  const output = context.createMediaStreamDestination()
  context.createMediaStreamSource(microphone).connect(input).connect(output)
  // Measured before the track is muted, to hear when to open it.
  const level = createMeter(input)
  const sent = output.stream.getAudioTracks()[0]
  sent.enabled = false

  // Sound only leaves a browser that has seen a click or a key: each one wakes the context and the voices.
  const elements = new Set<HTMLAudioElement>()
  const unlock = () => {
    if (context.state === "suspended") void context.resume().catch(() => {})

    for (const element of elements) void element.play().catch(() => {})
  }
  window.addEventListener("pointerdown", unlock)
  window.addEventListener("keydown", unlock)

  return {
    stream: output.stream,
    createPeer: () => new RTCPeerConnection({ iceServers: servers }),
    createSpeaker(stream) {
      // Chrome only feeds the audio graph a remote stream that also plays.
      const element = new Audio()
      element.muted = true
      element.srcObject = stream
      void element.play().catch(() => {})
      elements.add(element)
      const source = context.createMediaStreamSource(stream)
      const level = context.createGain()
      const side = context.createStereoPanner()
      level.gain.value = 0
      source.connect(level).connect(side).connect(context.destination)
      const heard = createMeter(source)
      return {
        hear(gain, pan) {
          level.gain.setTargetAtTime(gain, context.currentTime, SMOOTHING)
          side.pan.setTargetAtTime(pan, context.currentTime, SMOOTHING)
        },
        level: heard,
        close() {
          elements.delete(element)
          element.srcObject = null
          source.disconnect()
          side.disconnect()
        },
      }
    },
    speak(talking, gain) {
      sent.enabled = talking
      input.gain.value = gain
    },
    level,
    close() {
      window.removeEventListener("pointerdown", unlock)
      window.removeEventListener("keydown", unlock)

      for (const track of microphone.getTracks()) track.stop()

      void context.close()
    },
  }
}

/** Root mean square of `samples` as 0 to 100: -60 dB to full scale. */
export const loudness = (samples: Float32Array): number => {
  let sum = 0

  for (const sample of samples) sum += sample * sample

  const decibels = 10 * Math.log10(sum / samples.length)
  return Math.min(100, Math.max(0, ((decibels + 60) / 60) * 100))
}
