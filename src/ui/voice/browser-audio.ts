/* The microphone and the speakers of the browser. */
import type { Speaker } from './voice-chat.ts'

/** Finds the address others can reach, behind most home routers. */
const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }]

/** Seconds over which a level moves, so that it never clicks. */
const SMOOTHING = 0.05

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
export async function openMicrophone(name: string) {
  const { mediaDevices } = navigator
  const stream = await mediaDevices.getUserMedia({ audio: PROCESSING })

  if (!name || stream.getAudioTracks()[0].label === name) return stream
  // Names are only listed once a microphone is allowed.
  const device = (await mediaDevices.enumerateDevices()).find(({ kind, label }) => kind === 'audioinput' && label === name)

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
export function createMeter(source: AudioNode) {
  const meter = source.context.createAnalyser()
  source.connect(meter)
  const samples = new Float32Array(meter.fftSize)
  return () => {
    meter.getFloatTimeDomainData(samples)
    return loudness(samples)
  }
}

export async function openBrowserAudio(name: string): Promise<BrowserAudio> {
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

  return {
    stream: output.stream,
    createPeer: () => new RTCPeerConnection({ iceServers: ICE_SERVERS }),
    createSpeaker(stream) {
      // Chrome only feeds the audio graph a remote stream that also plays.
      const element = new Audio()
      element.muted = true
      element.srcObject = stream
      void element.play().catch(() => {})
      const source = context.createMediaStreamSource(stream)
      const level = context.createGain()
      const side = context.createStereoPanner()
      level.gain.value = 0
      source.connect(level).connect(side).connect(context.destination)
      return {
        hear(gain, pan) {
          level.gain.setTargetAtTime(gain, context.currentTime, SMOOTHING)
          side.pan.setTargetAtTime(pan, context.currentTime, SMOOTHING)
        },
        close() {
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
      for (const track of microphone.getTracks()) track.stop()

      void context.close()
    },
  }
}

/** Root mean square of `samples` as 0 to 100: -60 dB to full scale. */
export function loudness(samples: Float32Array): number {
  let sum = 0

  for (const sample of samples) sum += sample * sample

  const decibels = 10 * Math.log10(sum / samples.length)
  return Math.min(100, Math.max(0, ((decibels + 60) / 60) * 100))
}
