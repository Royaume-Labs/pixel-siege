import { RadioGroup } from '@base-ui/react/radio-group'
import { useState } from 'react'
import { BaseAccordion } from '../base/accordion.jsx'
import { BaseAlertDialog } from '../base/alert-dialog.jsx'
import { BaseAutocomplete } from '../base/autocomplete.jsx'
import { BaseAvatar } from '../base/avatar.jsx'
import { BaseButton } from '../base/button.jsx'
import { BaseCheckbox } from '../base/checkbox.jsx'
import { BaseCheckboxGroup } from '../base/checkbox-group.jsx'
import { BaseCollapsible } from '../base/collapsible.jsx'
import { BaseCombobox } from '../base/combobox.jsx'
import { BaseContextMenu } from '../base/context-menu.jsx'
import { BaseDialog } from '../base/dialog.jsx'
import { BaseDrawer } from '../base/drawer.jsx'
import { BaseField } from '../base/field.jsx'
import { BaseFieldset } from '../base/fieldset.jsx'
import { BaseForm } from '../base/form.jsx'
import { BaseInput } from '../base/input.jsx'
import { BaseMenu } from '../base/menu.jsx'
import { BaseMenubar } from '../base/menubar.jsx'
import { BaseMeter } from '../base/meter.jsx'
import { BaseNavigationMenu } from '../base/navigation-menu.jsx'
import { BaseNumberField } from '../base/number-field.jsx'
import { BaseOtpField } from '../base/otp-field.jsx'
import { BasePopover } from '../base/popover.jsx'
import { BasePreviewCard } from '../base/preview-card.jsx'
import { BaseProgress } from '../base/progress.jsx'
import { BaseRadio } from '../base/radio.jsx'
import { BaseRadioGroup } from '../base/radio-group.jsx'
import { BaseScrollArea } from '../base/scroll-area.jsx'
import { BaseSelect } from '../base/select.jsx'
import { BaseSeparator } from '../base/separator.jsx'
import { BaseSlider } from '../base/slider.jsx'
import { BaseSwitch } from '../base/switch.jsx'
import { BaseTabs } from '../base/tabs.jsx'
import { BaseToast } from '../base/toast.jsx'
import { BaseToggle } from '../base/toggle.jsx'
import { BaseToggleGroup } from '../base/toggle-group.jsx'
import { BaseToolbar } from '../base/toolbar.jsx'
import { BaseTooltip } from '../base/tooltip.jsx'
import { Button } from '../components/button.jsx'
import { CardButton } from '../components/card-button.jsx'
import { Dialog } from '../components/dialog.jsx'
import { Gauge } from '../components/gauge.jsx'
import { Heading } from '../components/heading.jsx'
import { MenuList } from '../components/menu-list.jsx'
import { OptionGroup } from '../components/option-group.jsx'
import { Panel } from '../components/panel.jsx'
import { StatBar } from '../components/stat-bar.jsx'
import { TextField } from '../components/text-field.jsx'

const MODES = ['SOLO', 'MULTIJOUEUR', 'ENTRAÎNEMENT']
const ACTIONS = ['REPRENDRE', 'RECOMMENCER', 'QUITTER']
const LEVELS = [
  { value: 'easy', label: 'FACILE' },
  { value: 'normal', label: 'NORMAL' },
  { value: 'hard', label: 'DIFFICILE' },
]
const BRIEFING = 'Dix vagues. Une seule vie. Tenez la position.'
const SECTIONS = [
  { title: 'Commandes', content: 'ZQSD pour se déplacer.' },
  { title: 'Objectifs', content: BRIEFING },
]
const TABS = [
  { label: 'AUDIO', content: 'Volume et effets.' },
  { label: 'VIDÉO', content: 'Plein écran et qualité.' },
  { label: 'TOUCHES', content: 'Clavier et souris.' },
]
const WAVES = Array.from({ length: 12 }, (_, index) => `Vague ${index + 1}`)

function HandDialog({ trigger, placement }) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <>
      <Button onClick={() => setOpen(true)}>{trigger}</Button>
      {open && (
        <Dialog
          title="QUITTER ?"
          subtitle="La progression sera perdue."
          placement={placement}
          onClose={close}
        >
          <div className="gallery__row">
            <Button onClick={close}>ANNULER</Button>
            <Button variant="primary" onClick={close}>
              QUITTER
            </Button>
          </div>
        </Dialog>
      )}
    </>
  )
}

function HandOptions() {
  const [value, setValue] = useState('normal')

  return (
    <OptionGroup
      legend="Difficulté"
      options={LEVELS}
      value={value}
      onChange={setValue}
    />
  )
}

// Each row: name, hand-made version, Base UI version.
const ROWS = [
  {
    name: 'Bouton',
    hand: (
      <div className="gallery__row">
        <Button variant="primary">JOUER</Button>
        <Button>RETOUR</Button>
      </div>
    ),
    base: (
      <div className="gallery__row">
        <BaseButton variant="primary">JOUER</BaseButton>
        <BaseButton>RETOUR</BaseButton>
      </div>
    ),
  },
  {
    name: 'Champ + bouton',
    hand: (
      <div className="bui-inline compare__field-row">
        <TextField label="Code de la partie" />
        <Button>REJOINDRE</Button>
      </div>
    ),
    base: (
      <BaseForm
        label="Code de la partie"
        submit="REJOINDRE"
        error="Entrez un code."
      />
    ),
  },
  {
    name: 'Saisie',
    hand: <TextField label="Seed" placeholder="vide = aléatoire" />,
    base: <BaseInput aria-label="Seed" placeholder="vide = aléatoire" />,
  },
  {
    name: 'Champ décrit',
    base: <BaseField label="Pseudo" description="Visible par l’escouade." />,
  },
  {
    name: 'Choix unique',
    hand: <HandOptions />,
    base: <BaseRadioGroup label="Mode" options={MODES} />,
  },
  {
    name: 'Radio',
    base: (
      <RadioGroup defaultValue="first" aria-label="Vue">
        <BaseRadio value="first" label="1re personne" />
      </RadioGroup>
    ),
  },
  { name: 'Case à cocher', base: <BaseCheckbox label="Afficher la carte" /> },
  {
    name: 'Groupe de cases',
    base: <BaseCheckboxGroup label="HUD" options={['Carte', 'Boussole']} />,
  },
  { name: 'Interrupteur', base: <BaseSwitch label="Son" defaultChecked /> },
  { name: 'Curseur', base: <BaseSlider label="Volume" defaultValue={70} /> },
  {
    name: 'Nombre',
    base: <BaseNumberField label="Champ de vision" defaultValue={80} />,
  },
  { name: 'Code à cases', base: <BaseOtpField label="Code" length={6} /> },
  {
    name: 'Liste déroulante',
    base: <BaseSelect label="Difficulté" items={LEVELS} />,
  },
  { name: 'Combobox', base: <BaseCombobox label="Mode" items={MODES} /> },
  {
    name: 'Autocomplétion',
    base: <BaseAutocomplete label="Mode" items={MODES} />,
  },
  {
    name: 'Groupe de champs',
    base: (
      <BaseFieldset legend="Audio">
        <BaseSwitch label="Musique" />
      </BaseFieldset>
    ),
  },
  { name: 'Bascule', base: <BaseToggle>MUET</BaseToggle> },
  {
    name: 'Bascules',
    base: <BaseToggleGroup label="Vue" options={['1RE', '3E']} />,
  },
  {
    name: 'Jauge',
    hand: <Gauge label="Santé" current={65} max={100} />,
    base: <BaseMeter label="Santé" value={65} />,
  },
  {
    name: 'Progression',
    hand: <StatBar label="Chargement" current={40} max={100} text="40 %" />,
    base: <BaseProgress label="Chargement" value={40} />,
  },
  {
    name: 'Menu',
    hand: (
      <MenuList label="Pause">
        {ACTIONS.map((action) => (
          <Button key={action} variant="nav">
            {action}
          </Button>
        ))}
      </MenuList>
    ),
    base: <BaseMenu trigger="MENU" items={ACTIONS} />,
  },
  {
    name: 'Barre de menus',
    base: (
      <BaseMenubar
        menus={[
          { label: 'JEU', items: ACTIONS },
          { label: 'AIDE', items: ['COMMANDES'] },
        ]}
      />
    ),
  },
  {
    name: 'Navigation',
    base: <BaseNavigationMenu label="JOUER" links={MODES} />,
  },
  {
    name: 'Menu contextuel',
    base: <BaseContextMenu trigger="Clic droit" items={ACTIONS} />,
  },
  {
    name: 'Barre d’outils',
    base: <BaseToolbar label="Actions" actions={['CARTE', 'SAC', 'SON']} />,
  },
  { name: 'Onglets', base: <BaseTabs tabs={TABS} /> },
  {
    name: 'Modale',
    hand: <HandDialog trigger="Ouvrir" />,
    base: (
      <BaseDialog
        trigger="Ouvrir"
        title="QUITTER ?"
        description="La progression sera perdue."
        confirm="QUITTER"
      />
    ),
  },
  {
    name: 'Alerte',
    base: (
      <BaseAlertDialog
        trigger="Recommencer"
        title="RECOMMENCER ?"
        description="La vague en cours sera perdue."
        confirm="OUI"
      />
    ),
  },
  {
    name: 'Volet',
    hand: <HandDialog trigger="Ouvrir le volet" placement="right" />,
    base: (
      <BaseDrawer
        trigger="Ouvrir le volet"
        title="COMMANDES"
        description="ZQSD pour se déplacer."
      />
    ),
  },
  {
    name: 'Bulle',
    base: (
      <BasePopover
        trigger="Détails"
        title="CAUCHEMAR"
        description="+50 % d’ennemis."
      />
    ),
  },
  {
    name: 'Aperçu au survol',
    base: (
      <BasePreviewCard
        trigger="PIOCHE-9"
        description="Pistolet. 26 de dégâts."
      />
    ),
  },
  {
    name: 'Infobulle',
    base: <BaseTooltip trigger="Survolez" content="Recharger : R" />,
  },
  {
    name: 'Notification',
    base: (
      <BaseToast
        trigger="Notifier"
        title="Coffre ouvert"
        description="PULSE-R obtenu."
      />
    ),
  },
  { name: 'Accordéon', base: <BaseAccordion items={SECTIONS} /> },
  {
    name: 'Repliable',
    base: <BaseCollapsible title="Briefing" content={BRIEFING} />,
  },
  { name: 'Défilement', base: <BaseScrollArea lines={WAVES} /> },
  { name: 'Séparateur', base: <BaseSeparator /> },
  { name: 'Avatar', base: <BaseAvatar initials="PS" /> },
  {
    name: 'Carte cliquable',
    hand: <CardButton title="BLINDAGE" description="Dégâts réduits de 25 %." />,
  },
  { name: 'Panneau', hand: <Panel className="bui-content">Panneau</Panel> },
  { name: 'Titre', hand: <Heading title="DÉFAITE" tone="defeat" /> },
]

const missing = <span className="compare__missing">—</span>

/** Hand-made components on the left, their Base UI versions on the right. */
export function Compare() {
  return (
    <main className="compare">
      <div className="compare__row compare__row--head">
        <h2>Composant</h2>
        <h2>Fait main</h2>
        <h2>Base UI</h2>
      </div>
      {ROWS.map((row) => (
        <section key={row.name} className="compare__row">
          <h2>{row.name}</h2>
          <div>{row.hand ?? missing}</div>
          <div>{row.base ?? missing}</div>
        </section>
      ))}
    </main>
  )
}
