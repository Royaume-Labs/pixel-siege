import * as THREE from 'three'
import { describe, expect, it, vi } from 'vitest'
import { ModelLoader } from './model-loader.js'

describe('ModelLoader', () => {
  it('loads glTF resources through loadAsync', async () => {
    const gltf = { scene: new THREE.Group(), animations: [] }
    const loader = { loadAsync: vi.fn(async () => gltf) }
    const modelLoader = new ModelLoader({ loader })

    await expect(modelLoader.load('/assets/models/a.glb')).resolves.toBe(gltf)
    expect(loader.loadAsync).toHaveBeenCalledWith('/assets/models/a.glb')
  })

  it('supports callback-style loaders', async () => {
    const gltf = { scene: new THREE.Group() }
    const loader = {
      load: vi.fn((url, onLoad) => onLoad(gltf)),
    }
    const modelLoader = new ModelLoader({ loader })

    await expect(modelLoader.load('a.glb')).resolves.toBe(gltf)
    expect(loader.load).toHaveBeenCalledWith(
      'a.glb',
      expect.any(Function),
      undefined,
      expect.any(Function),
    )
  })

  it('wraps loading errors with the model url', async () => {
    const loader = { loadAsync: vi.fn().mockRejectedValue(new Error('404')) }
    const modelLoader = new ModelLoader({ loader })

    await expect(modelLoader.load('missing.glb')).rejects.toThrow(
      'Failed to load model "missing.glb": 404',
    )
    await expect(modelLoader.load('')).rejects.toThrow(TypeError)
  })

  it('clones scenes with shared geometry and materials but independent transforms', () => {
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshBasicMaterial()
    const scene = new THREE.Group()
    scene.name = 'source'
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.set(1, 2, 3)
    scene.add(mesh)
    const animations = [{ name: 'idle' }]
    const modelLoader = new ModelLoader({ loader: { loadAsync: vi.fn() } })

    const first = modelLoader.instantiate({ scene, animations })
    const second = modelLoader.instantiate({ scene, animations })

    expect(first.object).not.toBe(scene)
    expect(first.object).not.toBe(second.object)
    expect(first.object.children[0]).not.toBe(mesh)
    expect(first.object.children[0].geometry).toBe(geometry)
    expect(first.object.children[0].material).toBe(material)
    expect(first.animations).toBe(animations)

    first.object.position.set(10, 0, 0)
    first.object.children[0].position.set(5, 0, 0)
    expect(scene.position.toArray()).toEqual([0, 0, 0])
    expect(second.object.position.toArray()).toEqual([0, 0, 0])
    expect(mesh.position.toArray()).toEqual([1, 2, 3])
  })

  it('clones skinned meshes with an independent skeleton', () => {
    const geometry = new THREE.BoxGeometry()
    const material = new THREE.MeshBasicMaterial()
    const bone = new THREE.Bone()
    const skeleton = new THREE.Skeleton([bone])
    const mesh = new THREE.SkinnedMesh(geometry, material)
    mesh.bind(skeleton)
    const scene = new THREE.Group()
    scene.add(mesh)

    const modelLoader = new ModelLoader({ loader: { loadAsync: vi.fn() } })
    const { object } = modelLoader.instantiate({ scene })

    const clonedMesh = object.children[0]
    expect(clonedMesh).toBeInstanceOf(THREE.SkinnedMesh)
    expect(clonedMesh).not.toBe(mesh)
    expect(clonedMesh.skeleton).not.toBe(skeleton)
    expect(clonedMesh.skeleton.bones[0]).not.toBe(bone)
    expect(clonedMesh.geometry).toBe(geometry)
    expect(clonedMesh.material).toBe(material)
  })

  it('rejects a resource without a scene', () => {
    const modelLoader = new ModelLoader({ loader: { loadAsync: vi.fn() } })

    expect(() => modelLoader.instantiate(null)).toThrow(TypeError)
    expect(() => modelLoader.instantiate({})).toThrow(TypeError)
  })
})
