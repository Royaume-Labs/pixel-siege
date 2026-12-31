import type { ReactNode } from "react"
import { DEFAULT_SETTINGS, SETTING_RANGES } from "@/shared/constants/settings"
import { DEFAULT_BINDINGS } from "@/shared/constants/controls"
import type { Settings } from "@/shared/types/settings"
import { BaseSelect } from "@/ui/base/select"
import { BaseSlider } from "@/ui/base/slider"
import { BaseSwitch } from "@/ui/base/switch"
import { BaseTabs } from "@/ui/base/tabs"
import { Button } from "@/ui/components/button"
import { KeyBindings } from "@/ui/components/key-bindings"
import { MicrophoneSettings } from "@/ui/components/microphone-settings"
import { OptionGroup } from "@/ui/components/option-group"
import { PageScreen } from "@/ui/components/page-screen"
import type { ScreenVeil } from "@/ui/components/screen"
import { CONTROL_GROUPS } from "@/ui/controls-labels"
import { machineGpu } from "@/ui/hooks/machine-gpu"
import type { GpuInfo } from "@/game/render/gpu-tier"

const VIEWS = [
  { value: "first", label: "1re PERSONNE" },
  { value: "third", label: "3e PERSONNE" },
]

const QUALITIES = [
  { value: "auto", label: "AUTO" },
  { value: "high", label: "ÉLEVÉE" },
  { value: "medium", label: "MOYENNE" },
  { value: "low", label: "BASSE" },
]

/** What the tiers are called, to advise one from the machine. */
const QUALITY_NAMES: Readonly<Record<GpuInfo["tier"], string>> = { high: "élevée", medium: "moyenne", low: "basse" }

const CROSSHAIRS = [
  { value: "white", label: "BLANC" },
  { value: "green", label: "VERT" },
  { value: "yellow", label: "JAUNE" },
  { value: "cyan", label: "CYAN" },
  { value: "red", label: "ROUGE" },
  { value: "none", label: "AUCUN" },
]

const VOICE_MODES = [
  { value: "push-to-talk", label: "APPUYER POUR PARLER" },
  { value: "voice-activity", label: "DÉTECTION DE LA VOIX" },
]

export interface SettingsScreenProps {
  settings: Readonly<Settings>
  onChange: (settings: Settings) => void
  veil?: ScreenVeil
  onBack: () => void
}

const SettingCard = ({ title, children }: { title: string; children: ReactNode }) => {
  return (
    <section className="settings-card ui-panel">
      <h2 className="ui-section">{title}</h2>
      <div className="ui-form">{children}</div>
    </section>
  )
}

/** Every setting of the player: controls, display, HUD, audio and chat. */
export const SettingsScreen = ({ settings, onChange, veil, onBack }: SettingsScreenProps) => {
  const gpu = machineGpu()
  /** Fields of one section of the settings. */
  const section = <S extends keyof Settings>(name: S) => {
    const values = settings[name]
    const set =
      <K extends keyof Settings[S]>(key: K) =>
      (value: Settings[S][K]) =>
        onChange({
          ...settings,
          [name]: { ...values, [key]: value },
        })
    const reset = <Button onClick={() => onChange({ ...settings, [name]: DEFAULT_SETTINGS[name] })}>VALEURS PAR DÉFAUT</Button>
    return { values, set, reset }
  }

  const slider = (
    label: string,
    value: number,
    range: {
      min: number
      max: number
      step: number
    },
    onValueChange: (value: number) => void,
  ) => <BaseSlider label={label} value={value} min={range.min} max={range.max} step={range.step} onValueChange={onValueChange} />

  const controls = section("controls")
  const display = section("display")
  const hud = section("hud")
  const audio = section("audio")
  const chat = section("chat")
  const voice = section("voice")
  const { percent } = SETTING_RANGES

  const controlsTab = (
    <div className="settings-cards">
      <p className="ui-note">Cliquez sur une touche puis appuyez sur la nouvelle. Échap annule, Suppr efface. Une touche ne sert qu’à une action.</p>
      <SettingCard title="SOURIS & VISÉE">
        {slider("Sensibilité de la souris", controls.values.sensitivity, SETTING_RANGES.sensitivity, controls.set("sensitivity"))}
        {slider("Sensibilité en visée", controls.values.aimSensitivity, SETTING_RANGES.aimSensitivity, controls.set("aimSensitivity"))}
        <BaseSwitch label="Inverser l’axe vertical" checked={controls.values.invertY} onCheckedChange={controls.set("invertY")} />
        <BaseSwitch label="Viser par appui (sans maintenir)" checked={controls.values.toggleAim} onCheckedChange={controls.set("toggleAim")} />
        <BaseSwitch label="Sprinter par appui (sans maintenir)" checked={controls.values.toggleSprint} onCheckedChange={controls.set("toggleSprint")} />
        <Button
          onClick={() =>
            onChange({
              ...settings,
              controls: { ...DEFAULT_SETTINGS.controls, bindings: controls.values.bindings },
            })
          }
        >
          VALEURS PAR DÉFAUT
        </Button>
      </SettingCard>
      {CONTROL_GROUPS.map(({ title, actions }) => (
        <SettingCard key={title} title={title}>
          <KeyBindings actions={actions} bindings={controls.values.bindings} onChange={controls.set("bindings")} />
        </SettingCard>
      ))}
      <Button onClick={() => controls.set("bindings")(DEFAULT_BINDINGS)}>TOUCHES PAR DÉFAUT</Button>
    </div>
  )

  const displayTab = (
    <div className="settings-cards">
      <SettingCard title="VUE">
        <OptionGroup
          legend="Vue par défaut"
          options={VIEWS}
          value={display.values.view}
          onChange={(value) => display.set("view")(value as Settings["display"]["view"])}
        />
        {slider("Champ de vision", display.values.fov, SETTING_RANGES.fov, display.set("fov"))}
        {slider("Secousses de la caméra", display.values.screenShake, percent, display.set("screenShake"))}
        <BaseSwitch label="Mouvements de tête" checked={display.values.headBob} onCheckedChange={display.set("headBob")} />
      </SettingCard>
      <SettingCard title="IMAGE">
        <div>
          <span className="ui-label">Qualité graphique</span>
          <BaseSelect
            label="Qualité graphique"
            items={QUALITIES}
            value={display.values.quality}
            onValueChange={(value) => display.set("quality")(value as Settings["display"]["quality"])}
          />
          {gpu.renderer && (
            <p className="ui-note">
              Machine : {gpu.renderer} — qualité conseillée : {QUALITY_NAMES[gpu.tier]}.
              {display.values.quality === "auto" && " Auto la choisit, et la résolution suit les images par seconde."}
            </p>
          )}
        </div>
        {slider("Images par seconde (0 : sans limite)", display.values.maxFps, SETTING_RANGES.maxFps, display.set("maxFps"))}
        <BaseSwitch label="Plein écran" checked={display.values.fullscreen} onCheckedChange={display.set("fullscreen")} />
        <BaseSwitch label="Sang" checked={display.values.blood} onCheckedChange={display.set("blood")} />
        <BaseSwitch label="Compteur d’images par seconde" checked={display.values.showFps} onCheckedChange={display.set("showFps")} />
      </SettingCard>
      {display.reset}
    </div>
  )

  const hudTab = (
    <div className="settings-cards">
      <SettingCard title="ÉLÉMENTS DU HUD">
        {slider("Taille de l’interface", hud.values.scale, SETTING_RANGES.scale, hud.set("scale"))}
        <BaseSwitch label="Boussole" checked={hud.values.compass} onCheckedChange={hud.set("compass")} />
        <BaseSwitch label="Mini-carte" checked={hud.values.minimap} onCheckedChange={hud.set("minimap")} />
      </SettingCard>
      <SettingCard title="VISEUR">
        <OptionGroup
          legend="Viseur"
          options={CROSSHAIRS}
          value={hud.values.crosshair}
          onChange={(value) => hud.set("crosshair")(value as Settings["hud"]["crosshair"])}
        />
      </SettingCard>
      {hud.reset}
    </div>
  )

  const audioTab = (
    <div className="settings-cards">
      <SettingCard title="VOLUMES">
        {slider("Volume général", audio.values.master, percent, audio.set("master"))}
        {slider("Effets", audio.values.effects, percent, audio.set("effects"))}
        {slider("Ambiance", audio.values.ambience, percent, audio.set("ambience"))}
        {slider("Musique", audio.values.music, percent, audio.set("music"))}
        {slider("Interface", audio.values.interface, percent, audio.set("interface"))}
      </SettingCard>
      <SettingCard title="SON">
        <BaseSwitch label="Couper le son" checked={audio.values.muted} onCheckedChange={audio.set("muted")} />
      </SettingCard>
      {audio.reset}
    </div>
  )

  const chatTab = (
    <div className="settings-cards">
      <SettingCard title="TCHAT ÉCRIT">
        <BaseSwitch label="Tchat écrit" checked={chat.values.enabled} onCheckedChange={chat.set("enabled")} />
        {slider("Opacité du fond", chat.values.opacity, percent, chat.set("opacity"))}
        {slider("Taille du texte", chat.values.fontScale, SETTING_RANGES.scale, chat.set("fontScale"))}
      </SettingCard>
      {chat.reset}
    </div>
  )

  const voiceTab = (
    <div className="settings-cards">
      <SettingCard title="VOCAL DE PROXIMITÉ">
        <BaseSwitch label="Tchat vocal de proximité" checked={voice.values.enabled} onCheckedChange={voice.set("enabled")} />
        <MicrophoneSettings settings={voice.values} onDeviceChange={voice.set("microphone")} />
        <OptionGroup
          legend="Déclenchement"
          options={VOICE_MODES}
          value={voice.values.mode}
          onChange={(value) => voice.set("mode")(value as Settings["voice"]["mode"])}
        />
        {voice.values.mode === "voice-activity" &&
          slider("Seuil de détection (plus haut : moins sensible)", voice.values.threshold, percent, voice.set("threshold"))}
      </SettingCard>
      <SettingCard title="MICRO & MIXAGE">
        {slider("Volume des voix", voice.values.volume, percent, voice.set("volume"))}
        {slider("Gain du micro", voice.values.micGain, SETTING_RANGES.micGain, voice.set("micGain"))}
        {slider("Portée des voix (mètres)", voice.values.range, SETTING_RANGES.range, voice.set("range"))}
      </SettingCard>
      {voice.reset}
    </div>
  )

  return (
    <PageScreen title="PARAMÈTRES" subtitle="Enregistrés dans ce navigateur" veil={veil} wide onBack={onBack}>
      <BaseTabs
        tabs={[
          { label: "CONTRÔLES", content: controlsTab },
          { label: "AFFICHAGE", content: displayTab },
          { label: "INTERFACE", content: hudTab },
          { label: "AUDIO", content: audioTab },
          { label: "TCHAT", content: chatTab },
          { label: "VOCAL", content: voiceTab },
        ]}
      />
    </PageScreen>
  )
}
