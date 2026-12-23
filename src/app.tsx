import { useEffect, useRef, useState } from 'react'
import { CORE_EVENTS, GAME_STATES } from './game/core/constants.ts'
import { Game } from './game/core/game.ts'
import {
  CHARACTER_BODIES,
  DEFAULT_CHARACTER_BODY,
} from './game/data/character-bodies.ts'
import {
  CHARACTER_EQUIPMENT,
  toggleEquipment,
} from './game/data/character-equipment.ts'
import { DIFFICULTIES } from './game/data/difficulties.ts'
import { DEFAULT_HAIR_DYE, HAIR_DYES } from './game/data/hair-dyes.ts'
import { MODS } from './game/data/mods.ts'
import { WEAPONS } from './game/data/weapons.ts'
import { randomSeed } from './shared/utils/random-seed.ts'
import { useGameState } from './ui/hooks/use-game-state.ts'
import { EndScreen } from './ui/screens/end-screen.tsx'
import { Hud } from './ui/screens/hud.tsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from './ui/screens/hud-placeholder-snapshot.ts'
import { LoadingScreen } from './ui/screens/loading-screen.tsx'
import { MenuScreen } from './ui/screens/menu-screen.tsx'
import { MissileTargeting } from './ui/screens/missile-targeting.tsx'
import { ModsScreen } from './ui/screens/mods-screen.tsx'
import { PauseScreen } from './ui/screens/pause-screen.tsx'
import { DEFAULT_SETTINGS } from './ui/screens/default-settings.ts'
import { WebglScreen } from './ui/screens/webgl-screen.tsx'

// Plain values for the menu: the UI never imports game data itself.
const MENU_DIFFICULTIES = Object.values(DIFFICULTIES).map((difficulty) => ({
  id: difficulty.id,
  label: difficulty.label,
  weapons: difficulty.start.map(
    (id: any) => WEAPONS.find((weapon) => weapon.id === id).name,
  ),
  count: difficulty.count,
  health: difficulty.hp,
  damage: difficulty.dmg,
  loot: difficulty.loot,
  score: difficulty.scoreMul,
}))

const MENU_WARDROBE = {
  bodies: Object.values(CHARACTER_BODIES),
  hairDyes: Object.values(HAIR_DYES),
  items: CHARACTER_EQUIPMENT.map(({ id, slot }) => ({ id, slot })),
  toggle: toggleEquipment,
}

/** `?equipment=balaclava,hoodie`, developer helper. */
function initialAppearance() {
  const list = new URLSearchParams(window.location.search).get('equipment')
  return {
    body: DEFAULT_CHARACTER_BODY,
    hairDye: DEFAULT_HAIR_DYE,
    equipment: list ? list.split(',') : [],
  }
}

/** The placeholder snapshot with what the run publishes laid over it. */
function withLive(snapshot: Readonly<{ heading: 345; run: { wave: number; waveCount: number; score: number; kills: number; difficulty: string; seed: string }; objectives: { label: string; done: boolean }[]; vitals: { health: { current: number; max: number }; shield: { active: boolean; cooldown: number; charge: number } }; abilities: { key: string; label: string; cooldown: number }[]; weapons: { activeSlot: number; items: ({ name: string; type: string; model: string; rarity: { name: string; color: string }; magazine: number; reserve: number } | { name: string; type: string; model: string; rarity: { name: string; color: string }; magazine?: undefined; reserve?: undefined })[] }; minimap: { walls: { x: number; y: number; width: number; height: number }[]; chests: { x: number; y: number; content: string }[]; enemies: { x: number; y: number; type: string }[] }; crosshair: { spread: number } }>, live: { heading: any; position: any; health: any; dead: any; launcher: any; weapons: any } | null) {
  if (!live) return snapshot
  const { heading, position, health, dead, launcher, weapons } = live
  return {
    ...snapshot,
    heading,
    position,
    dead,
    launcher,
    weapons,
    vitals: { ...snapshot.vitals, health },
  }
}

export function App() {
  const canvasRef = useRef(null)
  const [game, setGame] = useState(null)
  const [failed, setFailed] = useState(false)
  const [loading, setLoading] = useState(false)
  const [map, setMap] = useState('')
  const [live, setLive] = useState(null)
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [appearance, setAppearance] = useState(initialAppearance)
  const state = useGameState(game)

  useEffect(() => {
    // Developer helpers: `?seed=ABC&overview&hour=22&weather=storm&equipment=balaclava,hoodie`.
    const params = new URLSearchParams(window.location.search)
    let created
    try {
      created = new Game({
        canvas: canvasRef.current,
        width: window.innerWidth,
        height: window.innerHeight,
        seed: params.get('seed') || randomSeed(),
        // Playtest loadout until pickups exist: two guns and the melee weapon.
        loadout: ['rifle', 'shotgun', 'axe'],
        overview: params.has('overview'),
        sky: {
          hour: params.has('hour') ? Number(params.get('hour')) : undefined,
          weather: params.get('weather') ?? undefined,
        },
      })
    } catch (error) {
      console.error('Cannot start the game', error)
      setFailed(true)
      return undefined
    }
    const unsubscribe = created.events.on(CORE_EVENTS.HUD_UPDATED, setLive)
    const handleResize = () =>
      created.resize(window.innerWidth, window.innerHeight)
    window.addEventListener('resize', handleResize)
    created.start()
    if (params.has('overview')) {
      const { equipment } = initialAppearance()
      created.setEquipment(equipment)
      created.startRun()
    }
    setGame(created)
    if (import.meta.env.DEV) {
      // Dev-only handle read by the in-engine character verification tool
      // (tools/character/verify-character-in-engine.mjs). The production
      // build drops the branch.
      window.__pixelSiegeGame = created
    }

    return () => {
      window.removeEventListener('resize', handleResize)
      unsubscribe()
      if (import.meta.env.DEV && window.__pixelSiegeGame === created) {
        delete window.__pixelSiegeGame
      }
      created.dispose()
    }
  }, [])

  // A menu over the run needs the mouse back.
  useEffect(() => {
    if (state === GAME_STATES.PAUSED || state === GAME_STATES.MODS) {
      game.input.exitPointerLock()
    }
  }, [game, state])

  // The game has no difficulty runtime yet: only the seed reaches it.
  function play(seed: string) {
    setLive(null)
    game.setEquipment(appearance.equipment)
    game.startRun(seed, appearance)
    game.input.requestPointerLock()
    const biome = game.world.layout?.biome.name ?? ''
    setMap(`${biome} · seed ${seed}`)
    setLoading(true)
    Promise.all([game.characterReady, game.weaponReady]).finally(() =>
      setLoading(false),
    )
  }

  function resume() {
    game.resume()
    game.input.requestPointerLock()
  }

  if (failed) return <WebglScreen />

  const inRun =
    state === GAME_STATES.PLAYING ||
    state === GAME_STATES.PAUSED ||
    state === GAME_STATES.MODS ||
    state === GAME_STATES.TARGETING
  const snapshot = withLive(HUD_PLACEHOLDER_SNAPSHOT, live)

  return (
    <>
      <canvas className="app-canvas" ref={canvasRef} />
      {/* Placeholder data for what the game does not publish yet. */}
      {inRun && (
        <>
          <div className="app-seed">{map}</div>
          <Hud snapshot={snapshot} />
        </>
      )}
      {state === GAME_STATES.TARGETING && live && (
        <MissileTargeting
          limit={live.mapLimit}
          position={live.position}
          onFire={(target) => game.closeTargeting(target)}
          onCancel={() => game.closeTargeting()}
        />
      )}
      {state === GAME_STATES.MENU && game && (
        <MenuScreen
          difficulties={MENU_DIFFICULTIES}
          settings={settings}
          onSettingsChange={setSettings}
          onPlay={({ seed }) => play(seed)}
          wardrobe={MENU_WARDROBE}
          appearance={appearance}
          onAppearanceChange={setAppearance}
        />
      )}
      {state === GAME_STATES.PAUSED && (
        <PauseScreen
          run={snapshot.run}
          // Empty weapon slots are not listed.
          weapons={snapshot.weapons.items.filter(Boolean)}
          mods={[]}
          settings={settings}
          onSettingsChange={setSettings}
          onResume={resume}
          onQuit={() => game.abandonRun()}
        />
      )}
      {/* No wave system yet: nothing opens the picker or ends a run. */}
      {state === GAME_STATES.MODS && (
        <ModsScreen mods={MODS.slice(0, 3)} onPick={() => game.closeMods()} />
      )}
      {state === GAME_STATES.END && (
        <EndScreen
          result={{ ...snapshot.run, victory: false, time: game.time }}
          onReplay={() => {
            game.returnToMenu()
            play(randomSeed())
          }}
          onMenu={() => game.returnToMenu()}
        />
      )}
      {loading && state === GAME_STATES.PLAYING && <LoadingScreen />}
    </>
  )
}
