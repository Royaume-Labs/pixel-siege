import * as THREE from 'three'

/**
 * Modular region meshes of the `character-base` export. Each value is the
 * base mesh name; the glTF loader suffixes split primitives (`_1`, `_2`), so
 * a mesh belongs to a region when its name equals the base name or starts
 * with `<baseName>_`.
 */
export const CHARACTER_REGION_MESHES = Object.freeze({
  torso: 'character-base-torso',
  head: 'character-base-head',
  arms: 'character-base-arms',
  hands: 'character-base-hands',
  legs: 'character-base-legs',
  feet: 'character-base-feet',
})

/**
 * Version of the exported rig contract: bone names, hierarchy and pivots of
 * `character-base`. Mirrors `asset.extras.rigVersion` in
 * `character-base.glb` and must be bumped together with the exporter when
 * the skeleton contract changes.
 */
export const CHARACTER_RIG_VERSION = 1

export const CHARACTER_REGIONS = Object.freeze({
  TORSO: 'torso',
  HEAD: 'head',
  ARMS: 'arms',
  HANDS: 'hands',
  LEGS: 'legs',
  FEET: 'feet',
})

/**
 * Bones the character representation drives, checked when the rig is built so
 * a rig/export mismatch fails explicitly instead of silently doing nothing.
 */
export const CHARACTER_REQUIRED_BONES = Object.freeze([
  'root',
  'hips',
  'spine',
  'chest',
  'neck',
  'head',
  'shoulder_left',
  'arm_upper_left',
  'arm_lower_left',
  'hand_left',
  'shoulder_right',
  'arm_upper_right',
  'arm_lower_right',
  'hand_right',
  'leg_upper_left',
  'leg_lower_left',
  'foot_left',
  'leg_upper_right',
  'leg_lower_right',
  'foot_right',
])

/**
 * Runtime wrapper around one instantiated character model.
 *
 * Resolves the region meshes and the bones of the exported rig by name, keeps
 * the rest pose so procedural poses can be reset every frame, and exposes the
 * glTF clips through a `THREE.AnimationMixer`. It owns its `ModelInstance`
 * scene graph only; geometry, materials and textures stay shared with the
 * cached asset and are released by the `AssetManager`.
 */
export class CharacterRig {
  declare mixer: any
  declare disposed: any
  declare root: Object3D<Object3DEventMap>
  declare activeAction: any
  declare clips: any
  declare bones: any
  declare rest: any
  declare regions: any
  declare instance: {
    dispose: any; object: THREE.Object3D; animations?: object[] 
}
  /**
   * @param {{ object: THREE.Object3D, animations?: object[] }} instance
   */
  constructor(instance: { object: THREE.Object3D; animations?: object[] }) {
    if (!instance || !instance.object?.isObject3D) {
      throw new TypeError('CharacterRig requires a model instance')
    }
    this.instance = instance
    this.root = instance.object
    this.regions = new Map()
    this.bones = new Map()
    this.rest = new Map()
    this.disposed = false

    for (const region of Object.values(CHARACTER_REGIONS)) {
      this.regions.set(region, [])
    }

    this.root.traverse((node: { isMesh: any; isSkinnedMesh: any; name: string; isBone: any; position: { clone: () => any }; quaternion: { clone: () => any } }) => {
      if (node.isMesh || node.isSkinnedMesh) {
        for (const [region, baseName] of Object.entries(
          CHARACTER_REGION_MESHES,
        )) {
          if (node.name === baseName || node.name.startsWith(`${baseName}_`)) {
            this.regions.get(region).push(node)
            break
          }
        }
      }
      if (node.isBone) {
        this.bones.set(node.name, node)
        this.rest.set(node.name, {
          position: node.position.clone(),
          quaternion: node.quaternion.clone(),
        })
      }
    })

    for (const [region, meshes] of this.regions) {
      if (meshes.length === 0) {
        throw new Error(`Character rig is missing the "${region}" region mesh`)
      }
    }
    for (const bone of CHARACTER_REQUIRED_BONES) {
      if (!this.bones.has(bone)) {
        throw new Error(`Character rig is missing the "${bone}" bone`)
      }
    }

    this.mixer = new THREE.AnimationMixer(this.root)
    this.clips = new Map(
      (instance.animations ?? []).map((clip) => [clip.name, clip]),
    )
    this.activeAction = null
  }

  /**
   * Look up a bone by name.
   *
   * @param {string} name
   * @returns {THREE.Bone | null}
   */
  getBone(name: string): THREE.Bone | null {
    return this.bones.get(name) ?? null
  }

  /**
   * Meshes of one region.
   *
   * @param {string} region One of `CHARACTER_REGIONS`.
   * @returns {THREE.Mesh[]}
   */
  getRegionMeshes(region: string): THREE.Mesh[] {
    const meshes = this.regions.get(region)
    if (!meshes) {
      throw new RangeError(`Unknown character region: "${region}"`)
    }
    return [...meshes]
  }

  /**
   * Show or hide one region mesh group (for example the head in FPS).
   *
   * @param {string} region One of `CHARACTER_REGIONS`.
   * @param {boolean} visible
   */
  setRegionVisible(region: string, visible: boolean) {
    for (const mesh of this.getRegionMeshes(region)) {
      mesh.visible = visible
    }
  }

  /**
   * Whether every mesh of a region is visible.
   *
   * @param {string} region One of `CHARACTER_REGIONS`.
   * @returns {boolean}
   */
  isRegionVisible(region: string): boolean {
    const meshes = this.getRegionMeshes(region)
    return meshes.length > 0 && meshes.every((mesh) => mesh.visible)
  }

  /**
   * Restore every bone to the rest pose of the exported rig.
   *
   * The mixer keeps a cached copy of the values it found on the bones when an
   * action started; writing to a bone outside the mixer while an action is
   * running leaves that action unable to drive the property again. Stop the
   * clip (`stopClip`) before resetting the pose, then play the next clip.
   */
  resetPose() {
    for (const [name, bone] of this.bones) {
      const rest = this.rest.get(name)
      bone.position.copy(rest.position)
      bone.quaternion.copy(rest.quaternion)
    }
  }

  /**
   * Set a bone rotation as an offset from the rest orientation (Euler XYZ,
   * radians). The exported bones all carry an identity rest rotation, so the
   * local axes match the model axes: +X right, +Y up, forward is -Z.
   *
   * @param {string} name
   * @param {number} x Rotation around the X axis (limb pitch).
   * @param {number} [y]
   * @param {number} [z]
   */
  setBoneRotation(name: string, x: number, y: number = 0, z: number = 0) {
    const bone = this.bones.get(name)
    if (!bone) {
      throw new Error(`Unknown character bone: "${name}"`)
    }
    bone.rotation.set(x, y, z)
  }

  /**
   * Translate a bone from its rest position.
   *
   * @param {string} name
   * @param {number} x
   * @param {number} y
   * @param {number} z
   */
  setBoneOffset(name: string, x: number, y: number, z: number) {
    const bone = this.bones.get(name)
    if (!bone) {
      throw new Error(`Unknown character bone: "${name}"`)
    }
    const rest = this.rest.get(name)
    bone.position.set(
      rest.position.x + x,
      rest.position.y + y,
      rest.position.z + z,
    )
  }

  /**
   * Whether the rig exports a clip with that name.
   *
   * @param {string} name
   * @returns {boolean}
   */
  hasClip(name: string): boolean {
    return this.clips.has(name)
  }

  /**
   * Duration of an exported clip in seconds, or 0 when the rig has no such
   * clip.
   *
   * @param {string} name
   * @returns {number}
   */
  getClipDuration(name: string): number {
    return this.clips.get(name)?.duration ?? 0
  }

  /**
   * Play one exported clip on the instance mixer.
   *
   * Requesting the clip that is already active keeps it running instead of
   * restarting it, so a state machine can call this every frame. A positive
   * `fade` cross-fades from the previous clip over that many seconds.
   *
   * @param {string} name Clip name (for example `pose_hand_rest` or `anim-run-forward`).
   * @param {object} [options]
   * @param {boolean} [options.loop]
   * @param {number} [options.fade]
   * @param {boolean} [options.restart]
   * @returns {THREE.AnimationAction}
   */
  playClip(name: string, { loop = false, fade = 0, restart = false }: { loop?: boolean; fade?: number; restart?: boolean } = {}): THREE.AnimationAction {
    const clip = this.clips.get(name)
    if (!clip) {
      throw new Error(`Unknown character clip: "${name}"`)
    }
    if (this.activeAction?.getClip() === clip && !restart) {
      return this.activeAction
    }
    const previous = this.activeAction
    const action = this.mixer.clipAction(clip)
    action.reset()
    action.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, Infinity)
    action.clampWhenFinished = true
    action.play()
    // Restarting the active clip reuses the same action: stopping it as if it
    // were the previous one would deactivate the action that was just started.
    if (previous && previous !== action) {
      if (fade > 0) previous.crossFadeTo(action, fade, false)
      else previous.stop()
    }
    this.activeAction = action
    return action
  }

  /**
   * Stop the active clip. Idempotent.
   */
  stopClip() {
    if (!this.activeAction) return
    this.activeAction.stop()
    this.activeAction = null
  }

  /**
   * Advance the active clip.
   *
   * @param {number} dt
   */
  update(dt: number) {
    this.mixer.update(dt)
  }

  /**
   * Release the instance scene graph and stop its clips. Idempotent.
   */
  dispose() {
    if (this.disposed) return
    this.mixer.stopAllAction()
    this.activeAction = null
    this.instance.dispose()
    this.disposed = true
  }
}
