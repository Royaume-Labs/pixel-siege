import { useState } from 'react'
import { Button } from '../components/button.tsx'
import { CardButton } from '../components/card-button.tsx'
import { OptionGroup } from '../components/option-group.tsx'
import { PageScreen } from '../components/page-screen.tsx'
import { Panel } from '../components/panel.tsx'

const SLOT_LABELS: Readonly<Record<string, string>> = {
  head: 'Tête',
  'head-cover': 'Couvre-casque',
  face: 'Visage',
  neck: 'Cou',
  torso: 'Haut',
  vest: 'Gilet',
  back: 'Dos',
  belt: 'Ceinture',
  arms: 'Bras',
  hands: 'Mains',
  legs: 'Jambes',
  knees: 'Genoux',
  feet: 'Pieds',
  patches: 'Écussons',
}

const ITEM_LABELS: Readonly<Record<string, string>> = {
  armband: 'Brassard',
  'assault-backpack': "Sac d'assaut",
  'baby-bonnet-propeller': 'Bonnet à hélice',
  'back-plate': 'Plaque dorsale',
  balaclava: 'Cagoule',
  'ballistic-vest': 'Gilet pare-balles',
  bandana: 'Bandana',
  beanie: 'Bonnet',
  bedroll: 'Sac de couchage',
  beret: 'Béret',
  binoculars: 'Jumelles',
  canteen: 'Gourde',
  carabiners: 'Mousquetons',
  'cargo-pants': 'Pantalon cargo',
  'chest-rig': 'Porte-chargeurs de poitrine',
  'combat-boots': 'Rangers',
  'combat-pants': 'Pantalon de combat',
  'combat-shirt': 'Chemise de combat',
  'combat-shorts': 'Short de combat',
  'custom-logo-patch': 'Écusson logo',
  'decorative-grenade': 'Grenade décorative',
  'dog-tags': "Plaques d'identité",
  'dump-pouch': 'Poche de récupération',
  'elbow-pads': 'Coudières',
  'face-mask': 'Masque facial',
  'field-hat': 'Chapeau de brousse',
  'field-jacket': 'Veste de campagne',
  'fingerless-gloves': 'Mitaines',
  'flag-patch': 'Écusson drapeau',
  'flip-flops': 'Tongs',
  'folding-shovel': 'Pelle pliante',
  'forearm-guards': 'Protège-avant-bras',
  gaiters: 'Guêtres',
  'gas-mask': 'Masque à gaz',
  'groin-protector': 'Protège-aine',
  'hard-knuckle-gloves': 'Gants coqués',
  'helmet-cover': 'Couvre-casque',
  holster: 'Holster',
  hoodie: 'Sweat à capuche',
  'hydration-pack': 'Poche à eau',
  'id-holder': 'Porte-badge',
  'knee-pads': 'Genouillères',
  'knife-sheath': 'Étui à couteau',
  'light-shoes': 'Chaussures légères',
  'magazine-pouches': 'Poches à chargeurs',
  'military-cap': 'Casquette militaire',
  'military-helmet': 'Casque militaire',
  'name-tape': 'Bande patronymique',
  'neck-gaiter': 'Tour de cou',
  'neck-protector': 'Protège-nuque',
  'night-vision-goggles': 'Lunettes de vision nocturne',
  'paracord-bracelet': 'Bracelet en paracorde',
  'patrol-pack': 'Sac de patrouille',
  'plate-carrier': 'Porte-plaques',
  'radio-backpack': 'Sac radio',
  'radio-unit': 'Radio',
  'rain-poncho': 'Poncho de pluie',
  'rank-chevron': 'Chevron de grade',
  'reflective-band': 'Bande réfléchissante',
  shemagh: 'Chèche',
  'shin-guards': 'Protège-tibias',
  'shoulder-pads': 'Épaulières',
  'side-plates': 'Plaques latérales',
  't-shirt': 'T-shirt',
  'tactical-belt': 'Ceinturon tactique',
  'tactical-gloves': 'Gants tactiques',
  'tactical-goggles': 'Lunettes tactiques',
  'tactical-headset': 'Casque radio',
  'tactical-helmet': 'Casque tactique',
  'tactical-jacket': 'Veste tactique',
  'tactical-sneakers': 'Baskets tactiques',
  'tactical-watch': 'Montre tactique',
  'thermal-sweater': 'Pull thermique',
  'thigh-pads': 'Cuissards',
  'tourniquet-pouch': 'Poche à garrot',
  'traffic-cone-hat': 'Cône de chantier',
  'unit-patch': "Écusson d'unité",
  ushanka: 'Chapka',
  'utility-pouch': 'Poche utilitaire',
  'winter-boots': "Bottes d'hiver",
  'winter-gloves': "Gants d'hiver",
}

const PREVIEWS = `${import.meta.env.BASE_URL}assets/models/character/previews/worn/`

const CAMOS = [
  { value: '', label: 'Origine' },
  { value: 'woodland', label: 'Forêt' },
  { value: 'desert', label: 'Désert' },
  { value: 'urban', label: 'Urbain' },
  { value: 'snow', label: 'Neige' },
]

export interface Appearance {
  body: string
  hairDye: string
  equipment: string[]
  /** Texture variant of the pieces that have one; empty for their own. */
  camo: string
}

/** What the game offers, with its compatibility rules in `toggle`. */
export interface Wardrobe {
  bodies: { id: string; label: string }[]
  hairDyes: { id: string; label: string }[]
  items: { id: string; slot: string }[]
  toggle: (worn: string[], id: string) => string[]
}

export interface WardrobeScreenProps extends Wardrobe {
  appearance: Appearance
  onChange: (appearance: Appearance) => void
  onBack: () => void
}

/**
 * Choice of the soldier's body, hair colour and equipment.
 *
 * `toggle` applies the game's compatibility rules.
 */
export function WardrobeScreen({
  bodies,
  hairDyes,
  items,
  toggle,
  appearance,
  onChange,
  onBack,
}: WardrobeScreenProps) {
  const slots = Object.keys(SLOT_LABELS).filter((slot) =>
    items.some((item) => item.slot === slot),
  )
  const [slot, setSlot] = useState('style')
  const [shown, setShown] = useState('')
  const { body, hairDye, equipment, camo } = appearance
  const set = (changes: Partial<Appearance>) =>
    onChange({ ...appearance, ...changes })

  const worn = items.filter((item) => item.slot === slot)
  const preview =
    worn.find((item) => item.id === shown) ??
    worn.find((item) => equipment.includes(item.id)) ??
    worn[0]

  return (
    <PageScreen
      title="VESTIAIRE"
      subtitle={`${equipment.length} pièce(s) portée(s)`}
      full
      onBack={onBack}
    >
      <div className="wardrobe">
        <div className="wardrobe__row" role="group" aria-label="Catégorie">
          {['style', ...slots].map((id) => (
            <Button
              key={id}
              size="small"
              aria-pressed={id === slot}
              onClick={() => setSlot(id)}
            >
              {id === 'style' ? 'Silhouette' : SLOT_LABELS[id]}
            </Button>
          ))}
          <Button
            size="small"
            disabled={equipment.length === 0}
            onClick={() => set({ equipment: [] })}
          >
            TOUT RETIRER
          </Button>
        </div>
        {slot === 'style' ? (
          <div className="ui-form">
            <OptionGroup
              legend="Silhouette"
              options={bodies.map(({ id, label }) => ({ value: id, label }))}
              value={body}
              onChange={(value) => set({ body: value })}
            />
            <OptionGroup
              legend="Cheveux"
              options={hairDyes.map(({ id, label }) => ({ value: id, label }))}
              value={hairDye}
              onChange={(value) => set({ hairDye: value })}
            />
            <OptionGroup
              legend="Camouflage"
              options={CAMOS}
              value={camo}
              onChange={(value) => set({ camo: value })}
            />
          </div>
        ) : (
          <div className="wardrobe__items">
            {worn.map(({ id }) => (
              <CardButton
                key={id}
                className="ui-card wardrobe__item"
                title={<img src={`${PREVIEWS}${id}-${body}.png`} alt="" />}
                description={ITEM_LABELS[id] ?? id}
                aria-pressed={equipment.includes(id)}
                onFocus={() => setShown(id)}
                onMouseEnter={() => setShown(id)}
                onClick={() => set({ equipment: toggle(equipment, id) })}
              />
            ))}
          </div>
        )}
        {preview && (
          <Panel className="wardrobe__preview">
            <img src={`${PREVIEWS}${preview.id}-${body}.png`} alt="" />
            <span className="ui-card__title">
              {ITEM_LABELS[preview.id] ?? preview.id}
            </span>
          </Panel>
        )}
      </div>
    </PageScreen>
  )
}
