import type { ScreenVeil } from '../components/screen.tsx'
import {
  DEFAULT_SETTINGS,
  SETTING_RANGES,
} from '../../shared/constants/settings.ts'
import type { Settings } from '../../shared/types/settings.ts'
import { BaseSelect } from '../base/select.tsx'
import { BaseSlider } from '../base/slider.tsx'
import { BaseSwitch } from '../base/switch.tsx'
import { BaseTabs } from '../base/tabs.tsx'
import { Button } from '../components/button.tsx'
import { KeyBindings } from '../components/key-bindings.tsx'
import { MicrophoneSettings } from '../components/microphone-settings.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { CONTROL_GROUPS } from '../controls-labels.ts'

const VIEWS = [
  { value: 'first', label: '1re PERSONNE' },
  { value: 'third', label: '3e PERSONNE' },
]

const QUALITIES = [
  { value: 'high', label: 'ÉLEVÉE' },
  { value: 'medium', label: 'MOYENNE' },
  { value: 'low', label: 'BASSE' },
]

const CROSSHAIRS = [
  { value: 'white', label: 'BLANC' },
  { value: 'green', label: 'VERT' },
  { value: 'yellow', label: 'JAUNE' },
  { value: 'cyan', label: 'CYAN' },
  { value: 'red', label: 'ROUGE' },
  { value: 'none', label: 'AUCUN' },
]

const VOICE_MODES = [
  { value: 'push-to-talk', label: 'APPUYER POUR PARLER' },
  { value: 'voice-activity', label: 'DÉTECTION DE LA VOIX' },
]

export interface SettingsScreenProps {
  settings: Readonly<Settings>
  onChange: (settings: Settings) => void
  veil?: ScreenVeil
  onBack: () => void
}

/** Every setting of the player: controls, display, HUD, audio and chat. */
export function SettingsScreen({
  settings,
  onChange,
  veil,
  onBack,
}: SettingsScreenProps) {
  /** Fields of one section of the settings. */
  function section<S extends keyof Settings>(name: S) {
    const values = settings[name]
    const set =
      <K extends keyof Settings[S]>(key: K) =>
      (value: Settings[S][K]) =>
        onChange({ ...settings, [name]: { ...values, [key]: value } })
    const reset = (
      <Button
        onClick={() =>
          onChange({ ...settings, [name]: DEFAULT_SETTINGS[name] })
        }
      >
        VALEURS PAR DÉFAUT
      </Button>
    )
    return { values, set, reset }
  }

  const slider = (
    label: string,
    value: number,
    range: { min: number; max: number; step: number },
    onValueChange: (value: number) => void,
  ) => (
    <BaseSlider
      label={label}
      value={value}
      min={range.min}
      max={range.max}
      step={range.step}
      onValueChange={onValueChange}
    />
  )

  const controls = section('controls')
  const display = section('display')
  const hud = section('hud')
  const audio = section('audio')
  const chat = section('chat')
  const voice = section('voice')
  const { percent } = SETTING_RANGES

  const mouseTab = (
    <div className="ui-form">
      {slider(
        'Sensibilité de la souris',
        controls.values.sensitivity,
        SETTING_RANGES.sensitivity,
        controls.set('sensitivity'),
      )}
      {slider(
        'Sensibilité en visée',
        controls.values.aimSensitivity,
        SETTING_RANGES.aimSensitivity,
        controls.set('aimSensitivity'),
      )}
      <BaseSwitch
        label="Inverser l’axe vertical"
        checked={controls.values.invertY}
        onCheckedChange={controls.set('invertY')}
      />
      <BaseSwitch
        label="Viser par appui (sans maintenir)"
        checked={controls.values.toggleAim}
        onCheckedChange={controls.set('toggleAim')}
      />
      <BaseSwitch
        label="Sprinter par appui (sans maintenir)"
        checked={controls.values.toggleSprint}
        onCheckedChange={controls.set('toggleSprint')}
      />
      <Button
        onClick={() =>
          onChange({
            ...settings,
            controls: {
              ...DEFAULT_SETTINGS.controls,
              bindings: controls.values.bindings,
            },
          })
        }
      >
        VALEURS PAR DÉFAUT
      </Button>
    </div>
  )

  const controlsTab = (
    <div className="ui-form">
      {mouseTab}
      {CONTROL_GROUPS.map(({ title, actions }) => (
        <section key={title} className="ui-form">
          <h2 className="ui-section">{title}</h2>
          <KeyBindings
            actions={actions}
            bindings={controls.values.bindings}
            onChange={controls.set('bindings')}
          />
        </section>
      ))}
    </div>
  )

  const displayTab = (
    <div className="ui-form">
      <OptionGroup
        legend="Vue par défaut"
        options={VIEWS}
        value={display.values.view}
        onChange={(value) =>
          display.set('view')(value as Settings['display']['view'])
        }
      />
      <div>
        <span className="ui-note">Qualité graphique</span>
        <BaseSelect
          label="Qualité graphique"
          items={QUALITIES}
          value={display.values.quality}
          onValueChange={(value) =>
            display.set('quality')(value as Settings['display']['quality'])
          }
        />
      </div>
      {slider(
        'Champ de vision',
        display.values.fov,
        SETTING_RANGES.fov,
        display.set('fov'),
      )}
      {slider(
        'Images par seconde (0 : sans limite)',
        display.values.maxFps,
        SETTING_RANGES.maxFps,
        display.set('maxFps'),
      )}
      {slider(
        'Secousses de la caméra',
        display.values.screenShake,
        percent,
        display.set('screenShake'),
      )}
      <BaseSwitch
        label="Mouvements de tête"
        checked={display.values.headBob}
        onCheckedChange={display.set('headBob')}
      />
      <BaseSwitch
        label="Plein écran"
        checked={display.values.fullscreen}
        onCheckedChange={display.set('fullscreen')}
      />
      <BaseSwitch
        label="Sang"
        checked={display.values.blood}
        onCheckedChange={display.set('blood')}
      />
      <BaseSwitch
        label="Compteur d’images par seconde"
        checked={display.values.showFps}
        onCheckedChange={display.set('showFps')}
      />
      {display.reset}
    </div>
  )

  const hudTab = (
    <div className="ui-form">
      {slider(
        'Taille de l’interface',
        hud.values.scale,
        SETTING_RANGES.scale,
        hud.set('scale'),
      )}
      <BaseSwitch
        label="Boussole"
        checked={hud.values.compass}
        onCheckedChange={hud.set('compass')}
      />
      <BaseSwitch
        label="Mini-carte"
        checked={hud.values.minimap}
        onCheckedChange={hud.set('minimap')}
      />
      <OptionGroup
        legend="Viseur"
        options={CROSSHAIRS}
        value={hud.values.crosshair}
        onChange={(value) =>
          hud.set('crosshair')(value as Settings['hud']['crosshair'])
        }
      />
      {hud.reset}
    </div>
  )

  const audioTab = (
    <div className="ui-form">
      {slider(
        'Volume général',
        audio.values.master,
        percent,
        audio.set('master'),
      )}
      {slider('Effets', audio.values.effects, percent, audio.set('effects'))}
      {slider(
        'Ambiance',
        audio.values.ambience,
        percent,
        audio.set('ambience'),
      )}
      {slider('Musique', audio.values.music, percent, audio.set('music'))}
      {slider(
        'Interface',
        audio.values.interface,
        percent,
        audio.set('interface'),
      )}
      <BaseSwitch
        label="Couper le son"
        checked={audio.values.muted}
        onCheckedChange={audio.set('muted')}
      />
      {audio.reset}
    </div>
  )

  const chatTab = (
    <div className="ui-form">
      <BaseSwitch
        label="Tchat écrit"
        checked={chat.values.enabled}
        onCheckedChange={chat.set('enabled')}
      />
      {slider(
        'Opacité du fond',
        chat.values.opacity,
        percent,
        chat.set('opacity'),
      )}
      {slider(
        'Taille du texte',
        chat.values.fontScale,
        SETTING_RANGES.scale,
        chat.set('fontScale'),
      )}
      {chat.reset}
    </div>
  )

  const voiceTab = (
    <div className="ui-form">
      <BaseSwitch
        label="Tchat vocal de proximité"
        checked={voice.values.enabled}
        onCheckedChange={voice.set('enabled')}
      />
      <MicrophoneSettings
        settings={voice.values}
        onDeviceChange={voice.set('microphone')}
      />
      <OptionGroup
        legend="Déclenchement"
        options={VOICE_MODES}
        value={voice.values.mode}
        onChange={(value) =>
          voice.set('mode')(value as Settings['voice']['mode'])
        }
      />
      {voice.values.mode === 'voice-activity' &&
        slider(
          'Seuil de détection (plus haut : moins sensible)',
          voice.values.threshold,
          percent,
          voice.set('threshold'),
        )}
      {slider(
        'Volume des voix',
        voice.values.volume,
        percent,
        voice.set('volume'),
      )}
      {slider(
        'Gain du micro',
        voice.values.micGain,
        SETTING_RANGES.micGain,
        voice.set('micGain'),
      )}
      {slider(
        'Portée des voix (mètres)',
        voice.values.range,
        SETTING_RANGES.range,
        voice.set('range'),
      )}
      {voice.reset}
    </div>
  )

  return (
    <PageScreen
      title="PARAMÈTRES"
      subtitle="Enregistrés dans ce navigateur"
      veil={veil}
      wide
      onBack={onBack}
    >
      <BaseTabs
        tabs={[
          { label: 'CONTRÔLES', content: controlsTab },
          { label: 'AFFICHAGE', content: displayTab },
          { label: 'INTERFACE', content: hudTab },
          { label: 'AUDIO', content: audioTab },
          { label: 'TCHAT', content: chatTab },
          { label: 'VOCAL', content: voiceTab },
        ]}
      />
    </PageScreen>
  )
}
