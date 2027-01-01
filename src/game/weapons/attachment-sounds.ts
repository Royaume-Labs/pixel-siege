/*
 * The sounds of a weapon as the attachments mounted make them, derived from
 * the weapon's own sounds through the profile of each attachment in the
 * catalogue: a suppressor's shot through a low-pass and quieter, a
 * compensator's through a high-pass and shorter, a drum's reload lower,
 * longer, with a click more. Until recorded ones come, these are derived
 * sounds; with nothing mounted, or nothing that sounds, a weapon sounds as
 * it does.
 */
import { SOUNDS, type SoundDefinition, type SoundLayer } from "@/game/data/sounds"
import { click, type Through } from "@/game/data/sound-recipes"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { ATTACHMENTS, type SoundProfile } from "@/game/weapons/attachment-catalogue"

type Shot = NonNullable<SoundProfile["shot"]>

/** A filter nothing hears: what a shot goes through when no attachment filters it, only softer, shorter or higher. */
const OPEN: Through = { filter: "lowpass", cutoff: 20000, q: 0.9, gain: 1, decay: 1 }

/** The profiles of what is mounted on a weapon, in the order of the catalogue; an attachment the game no longer has none. */
const profilesOf = (mounted: AttachmentLoadout): readonly SoundProfile[] =>
  ATTACHMENTS.flatMap((attachment) => (Object.values(mounted).includes(attachment.id) ? [attachment.sound] : []))

/** What a shot goes through when the attachments that shape it are several: the first filter's kind, the stricter cutoff, the shares multiplied. */
const throughOf = (shots: readonly Shot[]): Through => {
  const first = shots.find((shot) => shot.filter && shot.cutoff !== undefined)
  const through: Through = first ? { filter: first.filter!, cutoff: first.cutoff!, q: OPEN.q, gain: 1, decay: 1 } : { ...OPEN }

  for (const shot of shots) {
    if (shot !== first && shot.filter === through.filter && shot.cutoff !== undefined) {
      through.cutoff =
        through.filter === "lowpass"
          ? Math.min(through.cutoff, shot.cutoff)
          : Math.max(through.cutoff, shot.cutoff)
    }

    through.gain *= shot.gain ?? 1
    through.decay *= shot.decay ?? 1
  }

  return through
}

/** A layer of a shot as its attachments shape it: the noise cut by their filter, the pitch by their rate, the length by their decay, the loudness by their gain. */
const shaped = ({ wave, from, to, duration, delay, attack, gain, filter, ...rest }: SoundLayer, through: Through, rate: number): SoundLayer => {
  const noise = wave === "noise"
  const cut = (at: number) => (through.filter === "lowpass" ? Math.min(at, through.cutoff) : Math.max(at, through.cutoff))

  return {
    ...rest,
    wave,
    from: (noise ? cut(from) : from) * rate,
    to: (noise ? cut(to) : to) * rate,
    duration: duration * through.decay,
    delay: delay * through.decay,
    attack: attack * through.decay,
    gain: gain * through.gain,
    filter: noise && through.cutoff < OPEN.cutoff ? through.filter : filter,
  }
}

/** The sound of the shot of `weapon` as what is mounted on it makes it; its own without an attachment that sounds. */
export const shotSound = (weapon: string, mounted: AttachmentLoadout): SoundDefinition | undefined => {
  const own = SOUNDS[`shot-${weapon}`]
  const shots = profilesOf(mounted).flatMap((sound) => (sound.shot ? [sound.shot] : []))

  if (!own || !shots.length) return own

  const through = throughOf(shots)
  const rate = shots.reduce((rate, shot) => rate * (shot.rate ?? 1), 1)

  return {
    ...own,
    through,
    layers: own.layers.map((layer) => shaped(layer, through, rate)),
  }
}

/** The sound of the reload of `weapon` as what is mounted on it makes it: lower, longer, louder, clicked more. */
export const reloadSound = (weapon: string, mounted: AttachmentLoadout): SoundDefinition | undefined => {
  const own = SOUNDS[`reload-${weapon}`]
  const reloads = profilesOf(mounted).flatMap((sound) => (sound.reload ? [sound.reload] : []))

  if (!own || !reloads.length) return own

  const { rate, time, gain } = reloads.reduce<{
    rate: number
    time: number
    gain: number
  }>((shares, reload) => ({ rate: shares.rate * (reload.rate ?? 1), time: shares.time * (reload.time ?? 1), gain: shares.gain * (reload.gain ?? 1) }), {
    rate: 1,
    time: 1,
    gain: 1,
  })
  const length = Math.max(...own.layers.map(({ delay, duration }) => delay + duration))
  const clicks = reloads.flatMap((reload) => reload.clicks ?? [])

  return {
    ...own,
    layers: [
      ...own.layers.map(
        ({ from, to, duration, delay, attack, gain: loud, ...rest }) =>
          ({
            ...rest,
            from: from * rate,
            to: to * rate,
            duration: duration * time,
            delay: delay * time,
            attack: attack * time,
            gain: loud * gain,
          }) as SoundLayer,
      ),
      ...clicks.map((at) => click(2200 * rate, length * time * at, 0.5 * gain)),
    ],
  }
}

/** Whether a profile changes a sound at all. */
export const hasSound = ({ shot, reload }: SoundProfile) => !!(shot || reload)
