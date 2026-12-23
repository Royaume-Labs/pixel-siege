import { BaseSelect } from '../base/select.tsx'
import { BaseSlider } from '../base/slider.tsx'
import { BaseSwitch } from '../base/switch.tsx'
import { BaseTabs } from '../base/tabs.tsx'
import { ControlsList } from '../components/controls-list.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { PageScreen } from '../components/page-screen.tsx'

const SLIDERS = [
  { key: 'master', label: 'Volume général' },
  { key: 'effects', label: 'Effets' },
  { key: 'music', label: 'Musique' },
]

const VIEWS = [
  { value: 'first', label: '1re PERSONNE' },
  { value: 'third', label: '3e PERSONNE' },
]

const QUALITIES = [
  { value: 'high', label: 'ÉLEVÉE' },
  { value: 'medium', label: 'MOYENNE' },
  { value: 'low', label: 'BASSE' },
]

/**
 * Audio, controls and display settings. The game does not read them yet, and
 * the screen says so.
 *
 * @param {{
 *   settings: object,
 *   onChange: (settings: object) => void,
 *   veil?: 'menu' | 'blur' | 'dim',
 *   onBack: () => void,
 * }} props
 */
export function SettingsScreen({ settings, onChange, veil, onBack }: {
    settings: object
    onChange: (settings: object) => void
    veil?: 'menu' | 'blur' | 'dim'
    onBack: () => void
  }) {
  const set = (key: string) => (value: any) => onChange({ ...settings, [key]: value })

  const audio = (
    <div className="ui-form">
      {SLIDERS.map((slider) => (
        <BaseSlider
          key={slider.key}
          label={slider.label}
          value={settings[slider.key]}
          onValueChange={set(slider.key)}
        />
      ))}
      <BaseSwitch
        label="Couper le son"
        checked={settings.muted}
        onCheckedChange={set('muted')}
      />
    </div>
  )

  const controls = (
    <div className="ui-form">
      <p className="ui-note">Les touches ne sont pas encore modifiables.</p>
      <ControlsList />
    </div>
  )

  const display = (
    <div className="ui-form">
      <OptionGroup
        legend="Vue par défaut"
        options={VIEWS}
        value={settings.view}
        onChange={set('view')}
      />
      <div>
        <span className="ui-note">Qualité graphique</span>
        <BaseSelect
          label="Qualité graphique"
          items={QUALITIES}
          value={settings.quality}
          onValueChange={set('quality')}
        />
      </div>
      <BaseSwitch
        label="Plein écran"
        checked={settings.fullscreen}
        onCheckedChange={set('fullscreen')}
      />
    </div>
  )

  return (
    <PageScreen
      title="PARAMÈTRES"
      subtitle="Appliqués au jeu dans une prochaine version"
      veil={veil}
      wide
      onBack={onBack}
    >
      <BaseTabs
        tabs={[
          { label: 'AUDIO', content: audio },
          { label: 'CONTRÔLES', content: controls },
          { label: 'AFFICHAGE', content: display },
        ]}
      />
    </PageScreen>
  )
}
