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

export async function openBrowserAudio(): Promise<BrowserAudio> {
  const microphone = await navigator.mediaDevices.getUserMedia({
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
    },
  })
  const context = new AudioContext()
  void context.resume()
  const input = context.createGain()
  const output = context.createMediaStreamDestination()
  context.createMediaStreamSource(microphone).connect(input).connect(output)
  // Measured before the track is muted, to hear when to open it.
  const meter = context.createAnalyser()
  input.connect(meter)
  const samples = new Float32Array(meter.fftSize)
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
    level() {
      meter.getFloatTimeDomainData(samples)
      return loudness(samples)
    },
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
