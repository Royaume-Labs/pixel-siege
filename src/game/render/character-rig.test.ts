import * as THREE from 'three'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { ASSET_IDS } from './asset-registry.ts'
import {
  CHARACTER_REGIONS,
  CHARACTER_REQUIRED_BONES,
  CharacterRig,
} from './character-rig.ts'
import { createCharacterModelFactory } from './character-test-helper.ts'
import { ModelLoader } from './model-loader.ts'

let pipeline: { assetManager: any; modelFactory: any; modelLoader?: ModelLoader }

beforeAll(async () => {
  pipeline = await createCharacterModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

async function createRig() {
  const instance = await pipeline.modelFactory.create(ASSET_IDS.CHARACTER_BASE)
  return new CharacterRig(instance)
}

describe('CharacterRig', () => {
  it('resolves the 78 bones and the six region meshes of the exported rig', async () => {
    const rig = await createRig()

    expect(rig.bones.size).toBe(78)
    for (const bone of CHARACTER_REQUIRED_BONES) {
      const node = rig.getBone(bone)
      expect(node, bone).not.toBeNull()
      expect(node.isBone).toBe(true)
    }
    expect(Object.keys(CHARACTER_REGIONS)).toHaveLength(6)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.TORSO)).toHaveLength(2)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.HEAD)).toHaveLength(2)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.ARMS)).toHaveLength(1)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.HANDS)).toHaveLength(1)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.LEGS)).toHaveLength(1)
    expect(rig.getRegionMeshes(CHARACTER_REGIONS.FEET)).toHaveLength(2)
    for (const region of Object.values(CHARACTER_REGIONS)) {
      for (const mesh of rig.getRegionMeshes(region)) {
        expect(mesh.isSkinnedMesh).toBe(true)
        expect(mesh.skeleton.bones).toHaveLength(78)
      }
    }
    expect(rig.clips.size).toBe(87)
    expect(rig.hasClip('anim-run-forward')).toBe(true)
    expect(rig.hasClip('anim-idle-standing-to-crouched')).toBe(true)
    expect(rig.hasClip('anim-idle-prone-to-standing')).toBe(true)
    expect(rig.hasClip('anim-crouch-idle-to-walk')).toBe(true)
    expect(rig.hasClip('anim-crouch-walk-to-walk')).toBe(true)
    expect(rig.hasClip('anim-ground-rotate')).toBe(true)
    expect(rig.hasClip('anim-slide-start')).toBe(true)
    expect(rig.hasClip('anim-slide-drop')).toBe(true)
    expect(rig.hasClip('anim-slide-decelerate')).toBe(true)
    expect(rig.hasClip('anim-slide-exit')).toBe(true)
    expect(rig.hasClip('anim-roll-forward')).toBe(true)
    expect(rig.hasClip('anim-roll-backward')).toBe(true)
    expect(rig.hasClip('anim-roll-recovery')).toBe(true)
    expect(rig.hasClip('anim-fall-forward')).toBe(true)
    expect(rig.hasClip('anim-fall-backward')).toBe(true)
    expect(rig.hasClip('anim-fall-lateral')).toBe(true)
    expect(rig.hasClip('anim-impact-reaction')).toBe(true)
    expect(rig.hasClip('anim-head-rotation')).toBe(true)
    expect(rig.hasClip('anim-torso-rotation')).toBe(true)
    expect(rig.hasClip('anim-body-tilt')).toBe(true)
    expect(rig.hasClip('anim-gesture-middle-finger')).toBe(true)
    expect(rig.hasClip('anim-gesture-fist-bump')).toBe(true)
    expect(rig.hasClip('anim-slide-glide')).toBe(true)
    expect(rig.hasClip('anim-crouch-idle-to-strafe-left')).toBe(true)

    rig.dispose()
  })

  it('toggles region visibility and rejects unknown regions or bones', async () => {
    const rig = await createRig()

    rig.setRegionVisible(CHARACTER_REGIONS.HEAD, false)
    expect(rig.isRegionVisible(CHARACTER_REGIONS.HEAD)).toBe(false)
    expect(rig.isRegionVisible(CHARACTER_REGIONS.TORSO)).toBe(true)

    rig.setRegionVisible(CHARACTER_REGIONS.HEAD, true)
    expect(rig.isRegionVisible(CHARACTER_REGIONS.HEAD)).toBe(true)

    expect(() => rig.getRegionMeshes('tail')).toThrow(RangeError)
    expect(() => rig.setBoneRotation('missing_bone', 1)).toThrow(Error)
    expect(() => rig.setBoneOffset('missing_bone', 0, 1, 0)).toThrow(Error)

    rig.dispose()
  })

  it('applies bone rotations and offsets from the rest pose and resets them', async () => {
    const rig = await createRig()
    const arm = rig.getBone('arm_upper_right')
    const hips = rig.getBone('hips')
    const restArm = arm.position.clone()
    const restHips = hips.position.clone()

    rig.setBoneRotation('arm_upper_right', 0.9, 0, -0.2)
    rig.setBoneOffset('hips', 0, -0.3, 0)

    expect(arm.rotation.x).toBeCloseTo(0.9)
    expect(arm.rotation.z).toBeCloseTo(-0.2)
    expect(hips.position.y).toBeCloseTo(restHips.y - 0.3)
    expect(arm.position.y).toBeCloseTo(restArm.y)

    rig.resetPose()
    expect(arm.rotation.x).toBeCloseTo(0)
    expect(arm.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0)
    expect(hips.position.y).toBeCloseTo(restHips.y)

    rig.dispose()
  })

  it('plays a character animation clip with rest-relative bone offsets', async () => {
    const rig = await createRig()
    const hips = rig.getBone('hips')
    const legLeft = rig.getBone('leg_upper_left')
    const restHips = hips.position.clone()

    expect(rig.hasClip('anim-run-forward')).toBe(true)
    expect(rig.hasClip('anim-idle-crouched')).toBe(true)
    expect(rig.getClipDuration('anim-run-forward')).toBeCloseTo(0.72)

    rig.playClip('anim-run-forward', { loop: true })
    rig.update(0.18)
    expect(legLeft.rotation.x).toBeCloseTo((-18.35 * Math.PI) / 180, 2)
    expect(rig.getBone('leg_upper_right').rotation.x).toBeCloseTo(
      (81.8 * Math.PI) / 180,
      2,
    )

    // The clip is already active: requesting it again keeps it running.
    const action = rig.activeAction
    rig.playClip('anim-run-forward', { loop: true })
    expect(rig.activeAction).toBe(action)

    // Crouch clip moves the hips down from the rest position.
    rig.playClip('anim-idle-crouched', { loop: true, fade: 0.05 })
    rig.update(0.4)
    expect(hips.position.y).toBeCloseTo(restHips.y - 0.4, 2)

    // Stopping restores the mixer state so a procedural pose or a new clip
    // can take over the bones again.
    rig.stopClip()
    expect(rig.activeAction).toBeNull()
    rig.resetPose()
    expect(hips.position.y).toBeCloseTo(restHips.y)

    // Restarting the active clip rewinds it instead of keeping it running.
    rig.playClip('anim-run-forward', { loop: true })
    rig.update(0.3)
    rig.playClip('anim-run-forward', { loop: true, restart: true })
    rig.update(0.05)
    expect(rig.activeAction.time).toBeCloseTo(0.05, 3)

    rig.dispose()
  })

  it('plays the exported hand pose clips through the animation mixer', async () => {
    const rig = await createRig()
    const finger = rig.getBone('f_index_1_right')
    expect(finger.quaternion.angleTo(new THREE.Quaternion())).toBeCloseTo(0)

    rig.playClip('pose_hand_fist_right')
    rig.update(0.2)

    expect(finger.quaternion.angleTo(new THREE.Quaternion())).toBeGreaterThan(
      0.05,
    )
    expect(() => rig.playClip('missing_clip')).toThrow(Error)

    rig.playClip('pose_hand_open')
    rig.update(0.2)
    expect(rig.activeAction.time).toBeGreaterThan(0)

    rig.dispose()
  })

  it('detaches the instance on dispose and is idempotent', async () => {
    const rig = await createRig()
    const parent = new THREE.Group()
    parent.add(rig.root)
    expect(rig.root.parent).toBe(parent)

    rig.dispose()
    rig.dispose()

    expect(rig.root.parent).toBeNull()
    expect(rig.disposed).toBe(true)
  })
})
