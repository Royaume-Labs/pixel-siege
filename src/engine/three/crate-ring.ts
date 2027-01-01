import * as THREE from "three"
import type { CardPlace, CrateCard } from "@/engine/port"

/** Cards on the ring, a full turn: a card every twenty degrees, the ring clear of the crate on every side. */
export const RING_SLOTS = 18
const STEP_DEGREES = 360 / RING_SLOTS
const RADIUS = 2.4
/** The ring stands back from the crate: its card in front stays clear of the button of the interface, the cards behind far from the camera. */
const RING_BACK = 0.8
/** The ring stands low: a card behind it is hidden by its body from the camera of the room. */
const RING_Y = 0.45
/** A card of the ring, in metres. */
const CARD_WIDTH = 0.6
const CARD_HEIGHT = 0.7875
/** A turn of the ring, in seconds: it only goes forward, fast then slower, and stands still on the card won. */
const TURN_SECONDS = 2.4
/** The cards rise out of the floor as the lid is up, in that many seconds. */
const RISE_SECONDS = 0.6
const RISE_METRES = 0.18
/** A card the ring stopped on waits that long, then leaves for the list of the interface in that many seconds. */
const TAKE_BEAT = 0.35
const TAKE_SECONDS = 0.55
/** How far from the camera a card stands once it reached the list. */
const TAKE_DISTANCE = 4.6
/** Cards before the first of the strip, shown by the planes that start behind the crate. */
export const RING_LEAD = 9

const RARITY_HEX: Record<CrateCard["rarity"], string> = { common: "#b9b2c6", rare: "#5aa9ff", epic: "#c07dff", legendary: "#ffb347" }
const NOTCH = 12

const images = new Map<string, Promise<HTMLImageElement>>()

const image = (src: string) => {
  let pending = images.get(src)
  if (!pending) {
    pending = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error(`No picture at ${src}`))
      img.src = src
    })
    images.set(src, pending)
  }
  return pending
}

/** A block cut to the pixel corner, as the interface draws one. */
const block = (context: CanvasRenderingContext2D, width: number, height: number) => {
  context.beginPath()
  context.moveTo(NOTCH, 0)
  context.lineTo(width - NOTCH, 0)
  context.lineTo(width, NOTCH)
  context.lineTo(width, height - NOTCH)
  context.lineTo(width - NOTCH, height)
  context.lineTo(NOTCH, height)
  context.lineTo(0, height - NOTCH)
  context.lineTo(0, NOTCH)
  context.closePath()
}

/** A card as a texture: the picture whole over its name, framed in the colour of its rarity, red once won. */
const draw = async (card: CrateCard, landed: boolean) => {
  const canvas = document.createElement("canvas")
  canvas.width = 256
  canvas.height = 336
  const context = canvas.getContext("2d")
  if (!context) throw new Error("No canvas to draw a card on")
  block(context, 256, 336)
  context.fillStyle = landed ? "#221016" : "#17090d"
  context.fill()
  context.lineWidth = 6
  context.strokeStyle = landed ? "#f02030" : RARITY_HEX[card.rarity]
  context.stroke()
  const box = { x: 20, y: 20, width: 216, height: 186 }
  const sources = card.layers ? ["/assets/pictures/wardrobe/body.png", ...card.layers] : card.picture ? [card.picture] : []
  for (const src of sources) {
    const loaded = await image(src).catch(() => null)
    if (!loaded) continue
    const scale = Math.min(box.width / loaded.width, box.height / loaded.height)
    const width = loaded.width * scale
    const height = loaded.height * scale
    context.drawImage(loaded, box.x + (box.width - width) / 2, box.y + (box.height - height) / 2, width, height)
  }
  context.textAlign = "center"
  context.fillStyle = "#f2e9ea"
  context.font = "600 24px 'Saira Semi Condensed', sans-serif"
  context.fillText(card.name, 128, 240, 220)
  context.fillStyle = "#7a666d"
  context.font = "18px 'Share Tech Mono', monospace"
  context.fillText(card.kind, 128, 270, 220)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.magFilter = texture.minFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

/** Where the ring stands `share` of the way through a turn, in cards: forward, slowing down to a standstill on its place. */
const slide = (share: number) => 1 - (1 - share) ** 3

export interface CrateRing {
  /** The ring itself, to stand in a scene. */
  object: THREE.Group
  /** What the ring shows from now on, by place on the strip: `null` an empty place. */
  set: (strip: readonly (CrateCard | null)[]) => void
  /** The cards come into the room: they rise out of the floor from now on. */
  reveal: () => void
  /** Turns the ring to the place `to`, in cards from the start of the strip; resolves once it stands there. */
  spin: (to: number) => Promise<void>
  /** The card in front leaves the ring for `place`; resolves once it got there. */
  take: (place: CardPlace) => Promise<void>
  /** The ring at `time`, in seconds since the room began. */
  update: (time: number) => void
  dispose: () => void
}

interface Pose {
  position: THREE.Vector3
  quaternion: THREE.Quaternion
  scale: THREE.Vector3
}

/**
 * The ring of cards around a crate: a plane a place, each showing the card of the strip that stands there.
 * A plane takes the next card of the strip as it passes behind the crate, where nobody sees it change.
 */
export const createCrateRing = (camera: THREE.PerspectiveCamera): CrateRing => {
  const group = new THREE.Group()
  group.name = "ring"
  // The group turns about its own centre: the ring stands back from the crate as a whole, and stays there as it turns.
  group.position.z = RING_BACK
  // The cards come with the opening: a crate that waits is alone in the room.
  group.visible = false
  const textures = new Map<string, THREE.Texture>()
  const pending = new Map<string, Promise<THREE.Texture>>()

  /** The texture of a card, drawn once for it and for its state; asked for again when the first drawing was lost. */
  const textureOf = (card: CrateCard, landed: boolean) => {
    const key = `${card.key}:${landed ? 1 : 0}`
    const known = textures.get(key)
    if (known) return Promise.resolve(known)
    let loading = pending.get(key)
    if (!loading) {
      loading = draw(card, landed).then((texture) => {
        textures.set(key, texture)
        pending.delete(key)
        return texture
      })
      pending.set(key, loading)
      loading.catch(() => pending.delete(key))
    }
    return loading
  }

  const geometry = new THREE.PlaneGeometry(CARD_WIDTH, CARD_HEIGHT)
  const planes = Array.from({ length: RING_SLOTS }, (_, slot) => {
    const material = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.1, side: THREE.DoubleSide })
    const plane = new THREE.Mesh(geometry, material)
    const angle = THREE.MathUtils.degToRad(-slot * STEP_DEGREES)
    plane.position.set(RADIUS * Math.sin(angle), RING_Y, -RADIUS * Math.cos(angle))
    // The face of a plane looks the way it stands from the crate, outward: toward the camera when in front.
    plane.rotation.y = Math.PI - angle
    plane.visible = false
    group.add(plane)
    return plane
  })

  let strip: readonly (CrateCard | null)[] = []
  /** Where the ring stands, in cards from the start of the strip; nothing is stopped on yet. */
  let at = 0
  let from = 0
  let target = -1
  let turning: {
    start: number
    duration: number
  } | null = null
  let clock = 0
  let revealed = -1
  let landed: (() => void) | null = null
  let leaving: {
    mesh: THREE.Mesh
    from: Pose
    to: Pose
    start: number
    done: () => void
  } | null = null
  /** The place of the strip each plane shows, and whether in red: to know when it changes. */
  const shown = planes.map(() => ({ place: Number.NaN, won: false }))

  const cardAt = (place: number): CrateCard | null => strip[place + RING_LEAD] ?? null

  const refresh = () => {
    planes.forEach((plane, slot) => {
      // A plane takes the next card as it passes behind the crate, a turn apart.
      const place = slot + RING_SLOTS * Math.floor((at * STEP_DEGREES + 180 - slot * STEP_DEGREES) / 360)
      const card = cardAt(place)
      // A drop turns red once the ring stopped on it, and stays red for the rounds that follow.
      const won = !turning && card?.won === true && place <= target
      const state = shown[slot]!
      if (place === state.place && won === state.won) return
      state.place = place
      state.won = won
      const material = plane.material as THREE.MeshBasicMaterial
      if (!card) {
        plane.visible = false
        return
      }
      const key = `${card.key}:${won ? 1 : 0}`
      // A card shows once drawn: never a blank plane.
      const ready = textures.get(key) ?? textures.get(`${card.key}:0`)
      plane.visible = ready !== undefined
      if (ready) {
        material.map = ready
        material.needsUpdate = true
      }
      if (!textures.has(key)) {
        void textureOf(card, won).then((texture) => {
          if (state.place !== place || state.won !== won) return
          material.map = texture
          material.needsUpdate = true
          plane.visible = true
        })
      }
    })
  }

  return {
    object: group,
    set(next) {
      strip = next
      // A drop is red the moment the ring stops on it: its red face is drawn beforehand.
      for (const card of next) if (card?.won) void textureOf(card, true).catch(() => null)
      for (const state of shown) state.place = Number.NaN
      refresh()
    },
    reveal() {
      if (revealed < 0) revealed = clock
      group.visible = true
    },
    spin(to) {
      from = at
      target = to
      turning = { start: clock, duration: TURN_SECONDS }
      refresh()
      return new Promise<void>((resolve) => {
        landed = resolve
      })
    },
    take(place) {
      const slot = ((Math.round(at) % RING_SLOTS) + RING_SLOTS) % RING_SLOTS
      const plane = planes[slot]!
      // Nothing stands in front: the list takes its card without a flight.
      if (!plane.visible) return Promise.resolve()
      group.updateMatrixWorld(true)
      const from: Pose = {
        position: plane.getWorldPosition(new THREE.Vector3()),
        quaternion: plane.getWorldQuaternion(new THREE.Quaternion()),
        scale: new THREE.Vector3(1, 1, 1),
      }
      // The card stands before the camera at the end, the height of its place in the list.
      const ray = new THREE.Vector3(place.x, place.y, 0.5).unproject(camera).sub(camera.position).normalize()
      const to: Pose = {
        position: camera.position.clone().addScaledVector(ray, TAKE_DISTANCE),
        quaternion: camera.quaternion.clone(),
        scale: new THREE.Vector3().setScalar((place.height * TAKE_DISTANCE * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / CARD_HEIGHT),
      }
      const mesh = new THREE.Mesh(geometry, (plane.material as THREE.MeshBasicMaterial).clone())
      mesh.position.copy(from.position)
      mesh.quaternion.copy(from.quaternion)
      group.parent?.add(mesh)
      // The card left the ring: its place on the strip is empty from now on.
      const gone = shown[slot]!.place + RING_LEAD
      strip = strip.map((card, index) => (index === gone ? null : card))
      shown[slot]!.place = Number.NaN
      refresh()
      return new Promise<void>((resolve) => {
        leaving = { mesh, from, to, start: clock + TAKE_BEAT, done: resolve }
      })
    },
    update(time) {
      clock = time
      if (turning) {
        const share = Math.min(1, (clock - turning.start) / turning.duration)
        at = from + (target - from) * slide(share)
        if (share >= 1) {
          turning = null
          at = target
          landed?.()
          landed = null
        }
      }
      // A turn of the group about the vertical carries a plane from the angle it was placed at towards the camera.
      group.rotation.y = -THREE.MathUtils.degToRad(at * STEP_DEGREES)
      if (revealed >= 0) {
        const born = Math.min(1, (clock - revealed) / RISE_SECONDS)
        group.position.y = -(1 - slide(born)) * RISE_METRES
        for (const plane of planes) (plane.material as THREE.MeshBasicMaterial).opacity = born
      }
      refresh()
      if (leaving && clock >= leaving.start) {
        const share = Math.min(1, (clock - leaving.start) / TAKE_SECONDS)
        const { mesh, from, to, done } = leaving
        const eased = THREE.MathUtils.smoothstep(share, 0, 1)
        mesh.position.lerpVectors(from.position, to.position, eased)
        mesh.quaternion.slerpQuaternions(from.quaternion, to.quaternion, eased)
        mesh.scale.lerpVectors(from.scale, to.scale, eased)
        if (share >= 1) {
          group.parent?.remove(mesh)
          ;(mesh.material as THREE.Material).dispose()
          leaving = null
          done()
        }
      }
    },
    dispose() {
      if (leaving) {
        group.parent?.remove(leaving.mesh)
        ;(leaving.mesh.material as THREE.Material).dispose()
        leaving.done()
        leaving = null
      }
      geometry.dispose()
      for (const plane of planes) (plane.material as THREE.Material).dispose()
      for (const texture of textures.values()) texture.dispose()
      group.removeFromParent()
    },
  }
}
