import { useState } from 'react'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { Dialog, type DialogProps } from '../components/dialog.tsx'
import { Gauge } from '../components/gauge.tsx'
import { Heading } from '../components/heading.tsx'
import { MenuList } from '../components/menu-list.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { Panel } from '../components/panel.tsx'
import { TextField } from '../components/text-field.tsx'
import { Hud } from '../screens/hud.tsx'
import { HUD_PLACEHOLDER_SNAPSHOT } from '../screens/hud-placeholder-snapshot.ts'

const DIFFICULTIES = [
  { value: 'easy', label: 'FACILE', description: 'Butin x1,5' },
  { value: 'normal', label: 'NORMAL', description: 'Équilibre standard' },
  { value: 'hard', label: 'DIFFICILE', description: '+25% ennemis' },
  { value: 'nightmare', label: 'CAUCHEMAR', description: '1 seule trousse' },
]

const DIALOGS: {
  id: string
  button: string
  props: Pick<DialogProps, 'wide' | 'placement'>
  locked?: boolean
}[] = [
  { id: 'center', button: 'Modale', props: {} },
  { id: 'wide', button: 'Modale large', props: { wide: true } },
  { id: 'right', button: 'Volet droit', props: { placement: 'right' } },
  { id: 'left', button: 'Volet gauche', props: { placement: 'left' } },
  { id: 'bottom', button: 'Volet bas', props: { placement: 'bottom' } },
  { id: 'locked', button: 'Sans fermeture', props: {}, locked: true },
]

/** Every component of the library, for visual checks during development. */
export function Gallery() {
  const [openId, setOpenId] = useState<string | null>(null)
  const [difficulty, setDifficulty] = useState('normal')
  const [hudVisible, setHudVisible] = useState(false)
  const open = DIALOGS.find((dialog) => dialog.id === openId)
  const close = () => setOpenId(null)

  return (
    <main className="gallery">
      <Heading
        level={1}
        title={
          <>
            PIXEL SIEGE <span className="ui-title__accent">3D</span>
          </>
        }
        subtitle="Galerie de composants"
      />

      <section>
        <Heading title="Titres" />
        <Heading level={3} title="VICTOIRE" tone="victory" />
        <Heading level={3} title="DÉFAITE" tone="defeat" />
      </section>

      <section>
        <Heading title="Boutons" />
        <div className="gallery__row">
          <Button variant="primary">JOUER</Button>
          <Button>RETOUR AU MENU</Button>
          <Button size="small">ALÉATOIRE</Button>
          <Button disabled>INDISPONIBLE</Button>
        </div>
      </section>

      <section>
        <Heading title="Liste de menu" />
        <MenuList label="Pause">
          <Button variant="primary">REPRENDRE</Button>
          <Button>RECOMMENCER</Button>
          <Button>RETOUR AU MENU</Button>
        </MenuList>
      </section>

      <section>
        <Heading title="Panneau et jauge" />
        <Panel className="gallery__row">
          <span>Panneau</span>
        </Panel>
        <Gauge label="Santé" current={65} max={100} />
      </section>

      <section>
        <Heading title="Choix et saisie" />
        <TextField label="SEED" placeholder="vide = aléatoire" maxLength={16} />
        <OptionGroup
          legend="Difficulté"
          options={DIFFICULTIES}
          value={difficulty}
          onChange={setDifficulty}
        />
        <div className="ui-card-grid">
          <CardButton
            title="BLINDAGE"
            description="Dégâts subis réduits de 25 %."
          />
          <CardButton
            title="SUPER SAUT"
            description="L’onde de choc écrase les ennemis."
          />
        </div>
      </section>

      <section>
        <Heading title="Modales et volets" />
        <div className="gallery__row">
          {DIALOGS.map((dialog) => (
            <Button key={dialog.id} onClick={() => setOpenId(dialog.id)}>
              {dialog.button}
            </Button>
          ))}
          <Button onClick={() => setHudVisible(!hudVisible)}>
            {hudVisible ? 'Masquer le HUD' : 'Afficher le HUD'}
          </Button>
        </div>
      </section>

      {open && (
        <Dialog
          title="PAUSE"
          subtitle="Partie en cours"
          onClose={open.locked ? undefined : close}
          {...open.props}
        >
          <MenuList>
            <Button variant="primary" onClick={close}>
              REPRENDRE
            </Button>
            <Button onClick={close}>RETOUR AU MENU</Button>
          </MenuList>
        </Dialog>
      )}
      {hudVisible && <Hud snapshot={HUD_PLACEHOLDER_SNAPSHOT} />}
    </main>
  )
}
