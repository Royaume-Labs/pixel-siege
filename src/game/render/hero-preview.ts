/*
 * The soldier of the home screen, on its own canvas: dressed with the look of
 * the player, it walks, runs, takes its rifle, aims, fires, reloads and
 * salutes, with the clips of the game and real shots.
 */
import * as THREE from "three"

import { DEFAULT_SHOT_EFFECTS, SHOT_EFFECTS } from "@/game/data/shot-effects"
import type { SkinLoadout } from "@/game/data/skins"
import type { SoldierLook } from "@/game/data/wardrobe"
import { ArmAnimator, ArmLayer, clipsByName } from "@/game/render/arm-clips"
import { heldWeapon, type HeldModel } from "@/game/render/arm-weapon"
import { ASSET_IDS } from "@/game/render/asset-registry"
import type { ModelSource } from "@/game/render/model-factory"
import { claimCanvas, NO_CANVAS, releaseRenderer } from "@/game/render/renderer"
import { ShotEffectsView } from "@/game/render/shot-effects-view"
import { dressSoldier } from "@/game/render/soldier-look"

const FOV = 26
const SPAN = 3.4
const CENTER = 1.05
const TURN = 0.4
const FADE = 0.32
/** Bones the weapon clips take over. */
const UPPER = /^(torso|head|arm_|forearm_|hand_|fingers|fingertips|thumb)/
const LEGS = "#legs"
const WEAPON = "rifle"

interface Step {
  at: number
  run: () => void
}

export const createHeroPreview = async (canvas: HTMLCanvasElement | null, models: ModelSource, skins: SkinLoadout = {}) => {
  if (!canvas) throw new Error(NO_CANVAS)

  // Before any model is waited for: a canvas given to two renderers gets both before either gives its context back.
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true })
  claimCanvas(canvas, renderer)

  try {
    return await dress(renderer, canvas, models, skins)
  } catch (error) {
    releaseRenderer(canvas, renderer)
    throw error
  }
}

const dress = async (renderer: THREE.WebGLRenderer, canvas: HTMLCanvasElement, models: ModelSource, skins: SkinLoadout) => {
  renderer.setClearAlpha(0)
  const soldier = await models.create(ASSET_IDS.PLAYER_SOLDIER)

  const upperClips = await models.create(ASSET_IDS.ARMS_SOLDIER_CLIPS)

  const upper = clipsByName(upperClips.animations)
  upperClips.dispose()

  const scene = new THREE.Scene()
  scene.add(new THREE.HemisphereLight(0xfff0ea, 0x40161c, 2.2))
  const key = new THREE.DirectionalLight(0xffffff, 1.8)
  key.position.set(1.5, 2.5, -2)
  const rim = new THREE.DirectionalLight(0xff3040, 1.6)
  rim.position.set(-2, 1.5, 2)
  scene.add(key, rim)

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 20)
  const tangent = Math.tan(THREE.MathUtils.degToRad(FOV / 2))
  // The model faces -Z.
  camera.position.set(0, CENTER, -SPAN / 2 / tangent)
  camera.lookAt(0, CENTER, 0)
  scene.add(soldier.object)

  const shots = new ShotEffectsView({
    heightAt: () => 0,
  })
  scene.add(shots.group)

  const mixer = new THREE.AnimationMixer(soldier.object)
  const actions = new Map<string, THREE.AnimationAction>()
  const add = (name: string, clip: THREE.AnimationClip) => actions.set(name, mixer.clipAction(clip))

  for (const clip of soldier.animations) {
    add(clip.name, clip)
    const legs = clip.clone()
    legs.tracks = legs.tracks.filter(({ name }) => !UPPER.test(name))
    add(`${clip.name}${LEGS}`, legs)
  }

  const bodyUpper = new ArmLayer(mixer, upper)
  const arms = new ArmAnimator()

  const held: HeldModel | null = await heldWeapon(WEAPON, models, skins[WEAPON])

  if (held) {
    const bone = soldier.object.getObjectByName("weapon_right") ?? soldier.object
    bone.add(held.object)
    held.object.visible = false
  }

  let current: THREE.AnimationAction | null = null
  const playBody = (name: string, loop = true) => {
    const next = actions.get(name) ?? actions.get("idle") ?? null

    if (!next || next === current) return

    current?.fadeOut(FADE)
    next.reset()
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1)
    next.clampWhenFinished = !loop
    next.fadeIn(FADE).play()
    current = next
  }

  let shown = false
  let elapsed = 0
  let step = 0
  let disposed = false
  let frame = 0
  let last = performance.now()

  const muzzle = new THREE.Vector3()
  const aim = new THREE.Vector3()
  const from = new THREE.Vector3()
  const to = new THREE.Vector3()
  const shooter = {
    locate: (part: string, out: THREE.Vector3) => {
      if (!held?.object.visible) return null

      const node = held.object.getObjectByName(part === "muzzle" ? "muzzle_point" : part)

      if (!node) return null

      node.updateWorldMatrix(true, false)
      return node.getWorldPosition(out)
    },
  }

  const fire = () => {
    if (!held) return

    arms.shoot()
    const located = shooter.locate("muzzle", muzzle)

    if (!located) return

    aim.set(0, 0, -1).applyQuaternion(soldier.object.quaternion)
    from.copy(located)
    to.copy(from).addScaledVector(aim, 28)
    shots.fire({
      effects: SHOT_EFFECTS[WEAPON] ?? DEFAULT_SHOT_EFFECTS,
      aim,
      beams: [{ from, to, color: 0xffd27a, life: 0.06, thickness: 0.02 }],
      particles: [],
    })
  }

  const equip = () => {
    if (!held) return

    shown = true
    held.object.visible = true
    arms.stance = "hold"
    arms.draw()
  }

  const holster = () => {
    shown = false
    if (held) held.object.visible = false
    arms.stop()
    arms.stance = "hold"
    bodyUpper.show(null)
  }

  const saluteAt = 10.8
  const saluteSeconds = actions.get("salute")?.getClip().duration ?? 2.4
  const calmAt = saluteAt + Math.max(saluteSeconds, 2.4)
  const loopAt = calmAt + 1.6
  const steps: Step[] = [
    {
      at: 0,
      run: () => playBody("walk"),
    },
    {
      at: 2.4,
      run: () => playBody("run"),
    },
    {
      at: 4.8,
      run: () => {
        equip()
        playBody(`idle${LEGS}`)
      },
    },
    {
      at: 6.2,
      run: () => (arms.stance = "aim"),
    },
    { at: 6.8, run: fire },
    { at: 7.02, run: fire },
    { at: 7.24, run: fire },
    { at: 7.46, run: fire },
    {
      at: 8,
      run: () => (arms.stance = "hold"),
    },
    {
      at: 8.5,
      run: () => arms.act([{ action: "reload", seconds: 2.1 }]),
    },
    {
      at: saluteAt,
      run: () => {
        holster()
        playBody("salute", false)
      },
    },
    {
      at: calmAt,
      run: () => playBody("idle"),
    },
  ]

  const reset = () => {
    elapsed = 0
    step = 0
    holster()
    playBody("walk")
  }

  const resize = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight

    if (disposed || !width || !height) return

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  playBody("walk")

  const tick = (now: number) => {
    if (disposed) return

    frame = requestAnimationFrame(tick)
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now
    const width = canvas.clientWidth
    const height = canvas.clientHeight

    if (!width || !height) return

    elapsed += dt
    if (elapsed >= loopAt) reset()

    while (step < steps.length && elapsed >= steps[step]!.at) steps[step++]!.run()

    if (shown && held) {
      const pose = arms.update(dt)
      const name = `${held.arm.model}__${pose.action}`
      bodyUpper.show(name, pose)
      held.layer.show(pose.action, pose)
      held.mixer.update(dt)
    }

    mixer.update(dt)
    shots.update(dt, shooter)

    soldier.object.rotation.y = TURN + Math.sin(now / 2200) * 0.4
    renderer.render(scene, camera)
  }

  frame = requestAnimationFrame(tick)

  return {
    async show(look: SoldierLook) {
      await dressSoldier(soldier.object, look, models)
    },
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      arms.stop()
      bodyUpper.show(null)
      held?.dispose()
      shots.dispose()
      mixer.stopAllAction()
      soldier.dispose()
      // The canvas is leaving: its context goes back now, not when collected.
      releaseRenderer(canvas, renderer)
    },
  }
}
