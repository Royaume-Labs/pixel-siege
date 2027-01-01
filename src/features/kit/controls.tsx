import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { IconButton } from "@/components/ui/icon-button"
import { Kbd } from "@/components/ui/kbd"
import { ProgressBar } from "@/components/ui/progress-bar"
import { Select } from "@/components/ui/select"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { Tabs } from "@/components/ui/tabs"
import { TextField } from "@/components/ui/text-field"
import { KitSection, KitRow } from "@/features/kit/section"

const VARIANTS = ["primary", "secondary", "ghost", "danger", "quiet"] as const
const SIZES = ["sm", "md", "lg"] as const
const TONES = ["steel", "siege", "roy", "success", "info", "danger", "common", "uncommon", "rare", "epic", "legendary", "exclusive"] as const

export const KitButtons = () => (
  <KitSection title="Boutons" subtitle="Cinq intentions, trois tailles ; le bloc s'enfonce dans son ombre quand on le pousse." columns={2}>
    <KitRow label="Intentions">
      {VARIANTS.map((variant) => (
        <Button key={variant} variant={variant} icon={variant === "primary" ? "play" : undefined}>
          {variant}
        </Button>
      ))}
    </KitRow>
    <KitRow label="Tailles">
      {SIZES.map((size) => (
        <Button key={size} size={size} variant="primary">
          Taille {size}
        </Button>
      ))}
    </KitRow>
    <KitRow label="États">
      <Button variant="primary" loading>
        Chargement
      </Button>
      <Button variant="primary" disabled>
        Désactivé
      </Button>
      <Button variant="secondary" disabled>
        Désactivé
      </Button>
      <Button variant="ghost" icon="bell">
        Icône
      </Button>
      <IconButton icon="gear" label="Paramètres" />
      <IconButton icon="close" label="Fermer" size="sm" />
    </KitRow>
    <KitRow label="Destructif">
      <Button variant="danger" icon="warning">
        Abandonner
      </Button>
      <Button variant="quiet" iconRight="arrow-right">
        Toutes les quêtes
      </Button>
    </KitRow>
  </KitSection>
)

export const KitBadges = () => (
  <KitSection title="Badges, puces, touches" columns={2}>
    <KitRow label="Badges · doux">
      {TONES.map((tone) => (
        <Badge key={tone} tone={tone}>
          {tone}
        </Badge>
      ))}
    </KitRow>
    <KitRow label="Badges · pleins et cerclés">
      {TONES.slice(0, 6).map((tone) => (
        <Badge key={tone} tone={tone} look="solid">
          {tone}
        </Badge>
      ))}
      {TONES.slice(0, 6).map((tone) => (
        <Badge key={tone} tone={tone} look="outline">
          {tone}
        </Badge>
      ))}
    </KitRow>
    <KitRow label="Puces">
      <Chip pressed>Arme</Chip>
      <Chip>Rareté</Chip>
      <Chip icon="filter" pressed>
        Filtré
      </Chip>
      <Chip disabled>Indisponible</Chip>
    </KitRow>
    <KitRow label="Touches">
      <Kbd>Échap</Kbd>
      <Kbd>Entrée</Kbd>
      <Kbd>←</Kbd>
      <Kbd>A</Kbd>
      <Kbd>Clic gauche</Kbd>
    </KitRow>
  </KitSection>
)

export const KitFields = () => {
  const [on, setOn] = useState(true)
  const [value, setValue] = useState(62)
  const [pick, setPick] = useState("normal")
  const [tab, setTab] = useState("a")
  const [query, setQuery] = useState("zombie")
  return (
    <KitSection title="Contrôles" columns={2}>
      <KitRow label="Interrupteur">
        <Switch checked={on} onCheckedChange={setOn} label="Boussole" />
        <Switch checked={!on} onCheckedChange={(next) => setOn(!next)} label="Mini-carte" />
        <Switch checked disabled onCheckedChange={() => undefined} label="Désactivé" />
      </KitRow>
      <KitRow label="Curseur" className="*:w-full">
        <Slider value={value} onChange={setValue} min={0} max={100} step={5} label="Sensibilité de la souris" format={(v) => `${v} %`} />
        <Slider value={78} onChange={() => undefined} min={60} max={100} step={1} label="Champ de vision" />
      </KitRow>
      <KitRow label="Sélecteur" className="*:w-full">
        <Select
          label="Qualité graphique"
          value={pick}
          onChange={setPick}
          options={[
            { value: "auto", label: "Auto" },
            { value: "high", label: "Élevée" },
            { value: "normal", label: "Moyenne" },
            { value: "low", label: "Basse" },
          ]}
        />
      </KitRow>
      <KitRow label="Champ de texte" className="*:w-full">
        <TextField label="Code de la partie" placeholder="CODE" maxLength={5} icon="target" />
        <TextField label="Pseudo" defaultValue="Steellgold" hint="Vingt-quatre caractères au plus." />
        <TextField label="Réservé" defaultValue="pixel-siege" error="Ce nom est déjà pris." />
        <TextField
          aria-label="Rechercher"
          look="quiet"
          type="search"
          icon="search"
          placeholder="Rechercher"
          value={query}
          onChange={(event) => setQuery(event.currentTarget.value)}
          onClear={() => setQuery("")}
        />
      </KitRow>
      <KitRow label="Onglets · barre" className="*:w-full">
        <Tabs
          label="Exemple"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "a", label: "Réglages", icon: "gear" },
            { value: "b", label: "Apparences", icon: "star" },
            { value: "c", label: "Accessoires", icon: "rifle" },
            { value: "d", label: "Verrouillé", icon: "lock", disabled: true },
          ]}
        />
      </KitRow>
      <KitRow label="Onglets · blocs" className="*:w-full">
        <Tabs
          label="Exemple blocs"
          look="blocks"
          value={tab}
          onValueChange={setTab}
          items={[
            { value: "a", label: "Skins complets" },
            { value: "b", label: "Pièces séparées" },
          ]}
        />
      </KitRow>
      <KitRow label="Barres de progression" className="*:w-full">
        <ProgressBar value={62} tone="siege" label="Quête">
          <span className="font-mono text-xs text-text-dim">62 %</span>
        </ProgressBar>
        <ProgressBar value={1240} max={5900} tone="roy" label="Expérience" />
        <ProgressBar value={3} max={4} tone="steel" size="lg" label="Réglages" />
        <ProgressBar value={0} indeterminate tone="steel" label="Chargement" />
      </KitRow>
    </KitSection>
  )
}
