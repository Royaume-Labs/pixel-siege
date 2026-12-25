import type { ReactNode } from 'react'
import { EndScreen } from '../screens/end-screen.tsx'
import { Hud } from '../screens/hud.tsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from '../screens/hud-placeholder-snapshot.ts'
import { LoadingScreen } from '../screens/loading-screen.tsx'
import { ModsScreen } from '../screens/mods-screen.tsx'
import { PauseScreen } from '../screens/pause-screen.tsx'
import { DEFAULT_SETTINGS } from '../../shared/constants/settings.ts'
import { WebglScreen } from '../screens/webgl-screen.tsx'

const nothing = () => {}

const RESULT = {
  wave: 10,
  waveCount: 10,
  score: 48210,
  kills: 214,
  time: 1265,
}

const MODS = [
  {
    id: 'fastreload',
    name: 'RECHARGE ÉCLAIR',
    desc: 'Rechargement 35% plus rapide sur toutes les armes',
    col: '#8fe4ff',
  },
  {
    id: 'vampire',
    name: 'VAMPIRISME',
    desc: '+8 PV par élimination',
    col: '#ff5fa2',
  },
  {
    id: 'hardened',
    name: 'ARMURE RÉACTIVE',
    desc: '-25% de dégâts subis',
    col: '#9aa3b8',
  },
]

function pause(multiplayer: boolean) {
  return (
    <PauseScreen
      onChangeView={nothing}
      onRestart={nothing}
      multiplayer={multiplayer}
      run={HUD_PLACEHOLDER_SNAPSHOT.run}
      weapons={HUD_PLACEHOLDER_SNAPSHOT.weapons.items.filter((item) => !!item)}
      mods={[]}
      settings={DEFAULT_SETTINGS}
      onSettingsChange={nothing}
      onResume={nothing}
      onQuit={nothing}
      onAbandon={nothing}
    />
  )
}

const SCREENS: Readonly<Record<string, ReactNode>> = {
  pause: pause(false),
  'pause-multiplayer': pause(true),
  mods: <ModsScreen mods={MODS} onPick={nothing} />,
  victory: (
    <EndScreen
      result={{ ...RESULT, victory: true }}
      onReplay={nothing}
      onMenu={nothing}
    />
  ),
  defeat: (
    <EndScreen
      result={{ ...RESULT, victory: false, wave: 6 }}
      onReplay={nothing}
      onMenu={nothing}
    />
  ),
  loading: <LoadingScreen />,
  webgl: <WebglScreen />,
}

/** Every screen the game cannot reach on demand: `/screens.html?screen=mods`. */
export function ScreensGallery() {
  const name = new URLSearchParams(window.location.search).get('screen')

  if (!name || !SCREENS[name]) {
    return (
      <ul>
        {Object.keys(SCREENS).map((key) => (
          <li key={key}>
            <a href={`?screen=${key}`}>{key}</a>
          </li>
        ))}
      </ul>
    )
  }

  return (
    <>
      <Hud snapshot={HUD_PLACEHOLDER_SNAPSHOT} />
      {SCREENS[name]}
    </>
  )
}
