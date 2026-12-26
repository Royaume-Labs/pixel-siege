import { World } from '../world/world.ts'
import { ScenarioGenerator } from '../world/scenario/scenario-generator.ts'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { GAME_STATES, PLAYER_VIEWS } from './constants.ts'
import { Game } from './game.ts'
import { INPUT_ACTIONS } from '../systems/input/input-bindings.ts'
import { INPUT_EVENTS } from '../systems/input/input-system.ts'
import type { InputSystem } from '../systems/input/input-system.ts'
import type { Renderer } from '../render/renderer.ts'
import { SceneManager } from '../render/scene-manager.ts'
import { CameraManager } from '../render/camera-manager.ts'
import { createCharacterModelFactory } from '../render/character-test-helper.ts'

let pipeline: Awaited<ReturnType<typeof createCharacterModelFactory>>

beforeAll(async () => {
  pipeline = await createCharacterModelFactory()
})

afterAll(() => {
  pipeline.assetManager.dispose()
})

function createStubInput() {
  const state = {
    forward: false,
    aim: false,
    slot: null as number | null,
    pressed: new Set(),
  }
  return {
    state,
    isDown: (action: string) =>
      (action === 'move-forward' && state.forward) ||
      (action === INPUT_ACTIONS.AIM && state.aim),
    consumeWheelSteps: () => 0,
    consumeWeaponSlot: () => {
      const { slot } = state
      state.slot = null
      return slot
    },
    wasPressed: (action: unknown) => state.pressed.has(action),
    consumeLook: (out = { x: 0, y: 0 }) => {
      out.x = 0
      out.y = 0
      return out
    },
    endFrame: vi.fn(),
    attach: vi.fn(),
    setActive: vi.fn(),
    dispose: vi.fn(),
  }
}

function createRenderingGame() {
  const renderer = { render: vi.fn(), resize: vi.fn(), dispose: vi.fn() }
  const sceneManager = new SceneManager()
  const cameraManager = new CameraManager()
  cameraManager.resize(16, 9)
  const loop = { start: vi.fn(), stop: vi.fn() }
  const input = createStubInput()
  const game = new Game({
    loop,
    // Partial stubs: only the members the game calls.
    renderer: renderer as unknown as Renderer,
    sceneManager,
    cameraManager,
    assetManager: pipeline.assetManager,
    modelFactory: pipeline.modelFactory,
    loadout: ['rifle', 'shotgun', 'axe'],
    world: new World({ generator: new ScenarioGenerator() }),
    input: input as unknown as InputSystem,
  })
  return { game, renderer, sceneManager, cameraManager, input }
}

// Every run builds a whole map.
describe('Game player runtime', { timeout: 60_000 }, () => {
  it('stays headless without a canvas or renderer', () => {
    const game = new Game({
      loop: { start: vi.fn(), stop: vi.fn() },
      world: new World({ generator: new ScenarioGenerator() }),
    })
    expect(game.renderer).toBeNull()
    expect(game.cameraManager).toBeNull()
    expect(game.characterView).toBeNull()
    expect(game.weaponView).toBeNull()

    game.startRun()
    expect(game.player).not.toBeNull()
    expect(game.movementSystem).not.toBeNull()
    expect(game.cameraController).toBeNull()
    expect(game.characterView).toBeNull()
    expect(game.weaponView).toBeNull()
    expect(() => game.update(0.016)).not.toThrow()
    expect(() => game.playWeaponAction('fire')).not.toThrow()
    expect(() => game.render()).not.toThrow()
  })

  it('creates the player runtime on startRun and tears it down on endRun', () => {
    const { game, sceneManager } = createRenderingGame()

    game.startRun()
    expect(game.state).toBe(GAME_STATES.PLAYING)
    expect(game.player).not.toBeNull()
    expect(game.movementSystem).not.toBeNull()
    expect(game.cameraController).not.toBeNull()
    expect(game.characterView).not.toBeNull()
    expect(sceneManager.has(game.characterView!.group)).toBe(true)
    expect(game.weaponView).not.toBeNull()
    expect(sceneManager.has(game.weaponView!.group)).toBe(true)

    game.endRun()
    expect(game.state).toBe(GAME_STATES.END)
    expect(game.player).toBeNull()
    expect(game.characterView).toBeNull()
    expect(game.weaponView).toBeNull()
    expect(sceneManager.children).toHaveLength(0)
  })

  it('loads the real character model into the scene through the asset pipeline', async () => {
    const { game, sceneManager } = createRenderingGame()
    game.startRun()
    await game.characterReady

    expect(game.characterLoadError).toBeNull()
    expect(game.characterView!.loaded).toBe(true)
    const names: string[] = []
    sceneManager.scene.traverse((node: { name: string }) => {
      names.push(node.name)
    })
    expect(names).toContain('torso')
    expect(names).toContain('head')
    expect(names).toContain('hand_right')
  })

  it('starts a run with the chosen body and refuses an unknown one', async () => {
    const { game } = createRenderingGame()
    expect(() => game.startRun('seed', { body: 'unknown' })).toThrow(RangeError)
    expect(game.state).toBe(GAME_STATES.MENU)

    game.startRun('seed', { body: 'female', hairDye: 'red' })
    await game.characterReady
    expect(game.player!.body).toBe('female')
    expect(game.player!.hairDye).toBe('red')
    expect(game.characterLoadError).toBeNull()
    expect(game.characterView!.loaded).toBe(true)
  })

  it('loads the assault rifle weapon view and hides the character arms', async () => {
    const { game, sceneManager } = createRenderingGame()
    game.startRun()
    await Promise.all([game.characterReady, game.weaponReady])

    expect(game.weaponLoadError).toBeNull()
    expect(game.weaponView!.loaded).toBe(true)
    expect(game.weaponView!.modelId).toBe('WEAPON_ASSAULT_RIFLE')
    expect(sceneManager.has(game.weaponView!.group)).toBe(true)
    expect(game.characterView!.armsVisible).toBe(false)

    game.update(0.016)
    const part = (body: 'firstPerson' | 'thirdPerson', name: string) =>
      game.characterView![body]!.root.getObjectByName(name)!.visible
    // The weapon brings its own arms; the own body shows its legs.
    expect(part('thirdPerson', 'arm_left')).toBe(false)
    expect(part('thirdPerson', 'arm_right')).toBe(false)
    expect(part('firstPerson', 'torso')).toBe(false)
    expect(part('firstPerson', 'leg_left')).toBe(true)
    const names: string[] = []
    sceneManager.scene.traverse((node: { name: string }) => {
      names.push(node.name)
    })
    expect(names).toContain('arm_left')
    expect(names).toContain('assault-rifle_receiver')
  })

  it('drives the weapon view from the player state and weapon actions', async () => {
    const { game, input } = createRenderingGame()
    game.startRun()
    await Promise.all([game.characterReady, game.weaponReady])

    game.update(0.016)
    expect(game.weaponView!.state).toBe('idle')
    expect(game.weaponView!.thirdPerson!.isPlayingClip('tp_idle')).toBe(true)

    input.state.forward = true
    game.update(0.05)
    expect(game.weaponView!.state).toBe('run')
    expect(game.weaponView!.thirdPerson!.isPlayingClip('tp_run')).toBe(true)

    input.state.aim = true
    game.update(0.016)
    expect(game.weaponView!.state).toBe('ads')
    input.state.aim = false

    game.playWeaponAction('reload')
    expect(game.weaponView!.thirdPerson!.isPlayingClip('tp_reload')).toBe(true)
    expect(game.weaponView!.firstPerson!.isPlayingClip('fp_reload')).toBe(true)

    game.pause()
    game.update(0.016)
    expect(game.weaponView!.thirdPerson!.isPlayingClip('tp_reload')).toBe(true)
  })

  it('switches the weapon in hand with the digit keys', async () => {
    const { game, input, cameraManager } = createRenderingGame()
    game.startRun()
    await game.weaponReady
    game.player!.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    game.player!.pitch = 0.8

    input.state.slot = 2
    game.update(0.016)
    expect(game.player!.weaponry.current!.id).toBe('shotgun')
    expect(game.weaponView!.modelId).toBe('WEAPON_SHOTGUN')
    expect(game.weaponView!.firstPerson!.isPlayingClip('fp_equip')).toBe(true)
    // The first-person arms follow the camera, pitch included.
    expect(
      game.weaponView!.anchor.quaternion.angleTo(
        cameraManager.camera.quaternion,
      ),
    ).toBeCloseTo(0, 6)
    expect(
      game.weaponView!.anchor.position.distanceTo(
        cameraManager.camera.position,
      ),
    ).toBeCloseTo(0, 6)
  })

  it('updates the player, the camera and the character view while playing', async () => {
    const { game, cameraManager, input } = createRenderingGame()
    game.startRun()
    await game.characterReady

    // Legacy start yaw is Math.PI: forward = (-sin yaw, -cos yaw) = world +Z.
    const startZ = game.player!.position.z
    input.state.forward = true
    game.update(0.05)
    input.state.forward = false
    expect(game.player!.position.z).toBeGreaterThan(startZ)
    expect(game.player!.moving).toBe(true)
    expect(game.characterView!.thirdPerson!.root.position.z).toBeCloseTo(
      game.player!.position.z,
      6,
    )
    expect(cameraManager.camera.position.z).toBeLessThan(
      game.player!.position.z,
    )

    const cameraBefore = cameraManager.camera.position.clone()
    game.pause()
    game.update(0.05)
    expect(game.player!.position.z).toBeGreaterThan(startZ)
    expect(cameraManager.camera.position.equals(cameraBefore)).toBe(true)
  })

  it('switches the rendered character between TPS and FPS with the player view', async () => {
    const { game } = createRenderingGame()
    game.startRun()
    await game.characterReady

    game.update(0.016)
    expect(game.characterView!.thirdPerson!.root.visible).toBe(true)
    expect(game.characterView!.firstPerson!.root.visible).toBe(false)

    game.player!.setViewMode(PLAYER_VIEWS.FIRST_PERSON)
    game.update(0.016)
    expect(game.characterView!.firstPerson!.root.visible).toBe(true)
    expect(game.characterView!.thirdPerson!.root.visible).toBe(false)
  })

  it('pauses the run when the pointer lock is lost', () => {
    const { game } = createRenderingGame()
    game.events.emit(INPUT_EVENTS.POINTER_LOCK_LOST, {})
    expect(game.state).toBe(GAME_STATES.MENU)

    game.startRun()
    expect(game.state).toBe(GAME_STATES.PLAYING)
    game.events.emit(INPUT_EVENTS.POINTER_LOCK_LOST, {})
    expect(game.state).toBe(GAME_STATES.PAUSED)
  })

  it('dispatches the interact action to the registered handlers', () => {
    const { game, input } = createRenderingGame()
    game.startRun()
    const interact = vi.fn(() => true)
    game.interaction.register('chest', { interact })

    game.update(0.016)
    expect(interact).not.toHaveBeenCalled()

    input.state.pressed.add(INPUT_ACTIONS.INTERACT)
    game.update(0.016)
    expect(interact).toHaveBeenCalledTimes(1)
    expect(input.endFrame).toHaveBeenCalled()
  })

  it('renders the scene through the camera in every state', async () => {
    const { game, renderer, cameraManager } = createRenderingGame()
    game.render()
    expect(renderer.render).toHaveBeenCalledWith(cameraManager)

    game.startRun()
    await game.characterReady
    game.update(0.016)
    game.render()
    expect(renderer.render).toHaveBeenCalledTimes(2)
    game.pause()
    game.render()
    expect(renderer.render).toHaveBeenCalledTimes(3)
  })

  it('forwards viewport resizes to the renderer and the camera', () => {
    const { game, renderer, cameraManager } = createRenderingGame()
    game.resize(640, 360, 1.5)

    expect(renderer.resize).toHaveBeenCalledWith(640, 360, 1.5)
    expect(cameraManager.camera.aspect).toBeCloseTo(640 / 360, 6)
  })
})
