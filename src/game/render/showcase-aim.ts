/*
 * Where a showcase zooms: the mount of a weapon it aims at, and how far the
 * camera stands from it.
 */
import * as THREE from "three"

import { aimOf as placed, type AttachmentMount } from "@/game/weapons/attachments"

/** The room a mount leaves around itself once zoomed on: a third of the weapon, in shares of the stage. */
const ZOOM_SHARE = 0.32
const ZOOM_MARGIN = 0.9
/** Never nearer than this share of the distance of the whole weapon. */
const ZOOM_LEAST = 0.25
const FOV = 30

/** Where a mount of the weapon shown stands: the bone it hangs on, and its place on it. */
export interface Aim {
  bone: THREE.Object3D
  offset: THREE.Vector3
}

/**
 * The aim of the mount `mount` on a weapon, `null` when the weapon has no
 * such mount or its model no such bone. What `composeWeapon` hung on the
 * bone for that mount is aimed at in its middle; the fixing point of the
 * mount otherwise.
 */
export const aimOf = (object: THREE.Object3D, weapon: string, mount: AttachmentMount | null): Aim | null => {
  const point = placed(weapon, mount)
  const bone = point ? object.getObjectByName(point.on) : null

  if (!point || !bone) return null

  // The whole chain refreshed, the lean the last zoom moved included: the box and the bone read in one state of the world.
  object.updateWorldMatrix(true, true)
  const hung = bone.children.filter((child) => child.userData.mount === mount)

  const box = hung.reduce((reach, child) => reach.union(new THREE.Box3().setFromObject(child)), new THREE.Box3().makeEmpty())

  return {
    bone,
    offset: box.isEmpty() ? new THREE.Vector3(...point.at) : bone.worldToLocal(box.getCenter(new THREE.Vector3())),
  }
}

/** How far the camera stands to frame a third of a model of reach `extent`, never nearer than a quarter nor farther than its whole distance: on a wide stage the whole stands close enough for that third to overflow. */
export const zoomDistance = (extent: number, whole: number) =>
  Math.min(whole, Math.max(whole * ZOOM_LEAST, (extent * ZOOM_SHARE) / (Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * ZOOM_MARGIN)))
