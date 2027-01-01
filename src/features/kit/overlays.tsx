import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Chip } from "@/components/ui/chip"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { ContextMenu } from "@/components/ui/context-menu"
import { Dialog } from "@/components/ui/dialog"
import { Menu } from "@/components/ui/menu"
import { entry, groupLabel, separator } from "@/components/ui/menu-entry"
import { FactList } from "@/components/ui/fact-list"
import { Kicker } from "@/components/ui/kicker"
import { TextField } from "@/components/ui/text-field"
import { Tooltip } from "@/components/ui/tooltip"
import { useToast } from "@/components/ui/toast-provider"
import { KitSection, KitRow } from "@/features/kit/section"

export const KitOverlays = () => {
  const { toast } = useToast()
  const [dialog, setDialog] = useState(false)
  const [confirm, setConfirm] = useState(false)
  return (
    <KitSection title="Superpositions" subtitle="Infobulles, menus, fenêtres, notifications : ce qui vient par-dessus, enfoncé dans la même encre." columns={2}>
      <KitRow label="Infobulle">
        <Tooltip content="Un mot sur ce que fait le bouton.">
          <Button variant="secondary" icon="info">
            Survolez-moi
          </Button>
        </Tooltip>
      </KitRow>
      <KitRow label="Menu déroulant">
        <Menu
          trigger={
            <Button variant="secondary" iconRight="chevron-down">
              Options
            </Button>
          }
          lines={[
            groupLabel("La classe"),
            entry({
              id: "rename",
              label: "Renommer",
              icon: "user",
              onSelect: () => toast({ title: "Renommer", tone: "steel" }),
            }),
            entry({
              id: "duplicate",
              label: "Dupliquer",
              icon: "plus",
              onSelect: () => toast({ title: "Dupliquer", tone: "steel" }),
            }),
            entry({ id: "lock", label: "Verrouillé", icon: "lock", disabled: true }),
            separator(),
            entry({
              id: "delete",
              label: "Supprimer",
              icon: "close",
              danger: true,
              onSelect: () => setConfirm(true),
            }),
          ]}
        />
      </KitRow>
      <KitRow label="Menu contextuel">
        <ContextMenu
          lines={[
            entry({
              id: "equip",
              label: "Équiper",
              icon: "check",
              onSelect: () => toast({ title: "Équipé", tone: "siege" }),
            }),
            entry({
              id: "preview",
              label: "Aperçu",
              icon: "play",
              onSelect: () => toast({ title: "Aperçu", tone: "steel" }),
            }),
            separator(),
            entry({
              id: "sell",
              label: "Revendre",
              icon: "coin",
              danger: true,
              onSelect: () => setConfirm(true),
            }),
          ]}
        >
          <Chip>Clic droit ici</Chip>
        </ContextMenu>
      </KitRow>
      <KitRow label="Fenêtres">
        <Button variant="secondary" onClick={() => setDialog(true)}>
          Ouvrir une fenêtre
        </Button>
        <Button variant="danger" onClick={() => setConfirm(true)}>
          Confirmation destructive
        </Button>
      </KitRow>
      <KitRow label="Notifications">
        <Button
          variant="ghost"
          onClick={() => toast({ kicker: "Boutique", title: "Achat réussi", detail: "Roi d'Ébène · 5 000 ROY", tone: "siege", icon: "bag" })}
        >
          Achat
        </Button>
        <Button variant="ghost" onClick={() => toast({ title: "Niveau 28 atteint", detail: "Le Détonateur s'ouvre au casier.", tone: "roy", icon: "bolt" })}>
          Niveau
        </Button>
        <Button variant="ghost" onClick={() => toast({ title: "Pas assez de ROY", tone: "danger", icon: "warning" })}>
          Refus
        </Button>
        <Button variant="ghost" onClick={() => toast({ title: "Quête terminée", tone: "success", icon: "check" })}>
          Succès
        </Button>
      </KitRow>
      <Dialog
        open={dialog}
        onOpenChange={setDialog}
        size="md"
        title="Fenêtre"
        description="Une question à laquelle on répond, ou un contenu qu'on feuillette."
        footer={
          <>
            <Button onClick={() => setDialog(false)}>Annuler</Button>
            <Button variant="primary" onClick={() => setDialog(false)}>
              Confirmer
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-16">
          <Kicker>Contenu</Kicker>
          <TextField label="Nom de la classe" defaultValue="Classe 1" hint="Vingt-quatre caractères au plus." />
          <FactList
            facts={[
              { label: "Arme principale", value: "AK-47" },
              { label: "Arme de poing", value: "GLOCK 17" },
            ]}
          />
        </div>
      </Dialog>
      <ConfirmDialog
        open={confirm}
        tone="danger"
        title="Supprimer ceci ?"
        message="Ce qui est supprimé ne revient pas. Cette action est irréversible."
        confirmLabel="Supprimer"
        onConfirm={() => {
          setConfirm(false)
          toast({ title: "Supprimé", tone: "danger", icon: "close" })
        }}
        onClose={() => setConfirm(false)}
      />
    </KitSection>
  )
}
