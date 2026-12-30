import { useState } from "react"
import { BaseSelect } from "@/ui/base/select"
import { Button } from "@/ui/components/button"
import { ButtonPanel } from "@/ui/components/button-panel"
import { PageScreen } from "@/ui/components/page-screen"
import { Panel } from "@/ui/components/panel"
import { TextField } from "@/ui/components/text-field"
import { formatNumber } from "@/ui/screens/hud-format"
import { KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { Standing } from "@/game/data/progression"
import { attachmentsFor, type AttachmentLoadout, MOUNT_LABELS, mountsOf } from "@/game/weapons/attachments"
import type { Profile } from "@/ui/hooks/use-profile"
import { useDevTools } from "@/ui/hooks/use-dev-tools"
import { INVENTORY_RUN } from "@/ui/screens/dev-inventory-fixture"
import { InventoryScreen, type InventoryScreenProps } from "@/ui/screens/inventory-screen"

export interface DevToolsScreenProps {
  standing: Standing
  /** Reads the profile again after each call: every screen follows. */
  refresh: () => Promise<Profile | null>
  /** A weapon in its skin, drawn on the stage of the inventory shown from here. */
  createShowcase?: InventoryScreenProps["createShowcase"]
  /** The main weapon of the class in use, whose attachments a run can be started with. */
  weapon?: string
  /** Every weapon redone with its parts, which a run can be started with in place of the main one. */
  weapons?: readonly string[]
  /** Starts a run on foot with `weapon` and these attachments in place of the main weapon of the class, for the run alone; nothing is written to the profile or to the saves. */
  onPlay?: (loadout: { weapon: string; attachments: AttachmentLoadout }) => Promise<void>
  onBack: () => void
}

const LEVELS = Array.from({ length: 51 }, (_, level) => ({ value: String(level), label: formatNumber(level) }))
const PRESTIGES = Array.from({ length: 6 }, (_, prestige) => ({ value: String(prestige), label: formatNumber(prestige) }))
const STANDARD = "Standard"

/** A whole number typed in a field, `null` for anything else. */
const whole = (text: string) => (/^-?\d+$/.test(text.trim()) ? Number(text) : null)

/**
 * OUTILS DE DÉVELOPPEMENT: the standing of the owner, a level to stand at,
 * XP to add, ROY to receive on the development bank, the inventory of a
 * run to look at without playing one, and a run to start with the attachments
 * of a weapon mounted. Loaded in development alone: it is not in the game
 * shipped.
 */
const DevToolsScreen = ({ standing, refresh, createShowcase, weapon, weapons = [], onPlay, onBack }: DevToolsScreenProps) => {
  const tools = useDevTools(refresh)
  const [level, setLevel] = useState(String(standing.level))
  const [prestige, setPrestige] = useState(String(standing.prestige))
  const [xp, setXp] = useState("")
  const [roy, setRoy] = useState("")
  const [note, setNote] = useState("")
  /** The inventory of the run that never was, shown as from the pause of a run. */
  const [inventory, setInventory] = useState(false)
  /** The weapon the run started from here carries in its main slot: the class's own, or one redone with its parts. */
  const [picked, setPicked] = useState(weapon ?? weapons[0] ?? "")
  /** What that run carries on it, by mount; a mount left `undefined` keeps its default. */
  const [mounted, setMounted] = useState<Record<string, string | undefined>>({})
  const [starting, setStarting] = useState(false)

  const run = async (answer: Promise<string>) => setNote(await answer)
  const shown = [...new Set([weapon, ...weapons].filter((id): id is string => !!id))]
  const mounts = picked ? mountsOf(picked) : []

  const start = async () => {
    if (!onPlay) return

    setStarting(true)
    setNote("")
    try {
      await onPlay({ weapon: picked, attachments: mounted })
    } catch (error: unknown) {
      setNote(error instanceof Error ? error.message : String(error))
    } finally {
      setStarting(false)
    }
  }

  if (inventory) {
    return <InventoryScreen {...INVENTORY_RUN} level={standing.level} createShowcase={createShowcase} veil="blur" onBack={() => setInventory(false)} />
  }

  return (
    <PageScreen title="OUTILS DE DÉVELOPPEMENT" subtitle="Pour essayer les écrans de la progression sans jouer des heures" wide onBack={onBack}>
      <Panel className="ui-tile dev-tools">
        <p role="status">
          Niveau {formatNumber(standing.level)} · {formatNumber(standing.into)} / {formatNumber(standing.needed)} XP · Prestige{" "}
          {formatNumber(standing.prestige)}
        </p>
        <BaseSelect label="Niveau" items={LEVELS} value={level} onValueChange={(value) => setLevel(value ?? level)} />
        <BaseSelect label="Prestige" items={PRESTIGES} value={prestige} onValueChange={(value) => setPrestige(value ?? prestige)} />
        <Button variant="primary" onClick={() => void run(tools.setLevel(Number(level), Number(prestige)))}>
          SE METTRE À CE NIVEAU
        </Button>
        <TextField label="XP" inputMode="numeric" value={xp} onChange={(event) => setXp(event.target.value)} />
        <Button disabled={whole(xp) === null} onClick={() => void run(tools.giveXp(whole(xp)!))}>
          AJOUTER
        </Button>
        <TextField label="ROY" inputMode="numeric" value={roy} onChange={(event) => setRoy(event.target.value)} />
        <Button disabled={whole(roy) === null} onClick={() => void run(tools.giveRoy(whole(roy)!))}>
          RECEVOIR
        </Button>
        <Button onClick={() => setInventory(true)}>VOIR L'INVENTAIRE EN PARTIE</Button>
        {note && (
          <p className="ui-note" role="alert">
            {note}
          </p>
        )}
      </Panel>
      {onPlay && (
        <Panel className="ui-tile dev-tools" aria-label="Essai en partie">
          <p className="ui-note">
            Une partie à pied, sans sauvegarde, avec la classe du profil et l'arme choisie à sa place principale, ses accessoires montés. Rien n'est écrit au
            profil.
          </p>
          <BaseSelect
            label="Arme"
            items={shown.map((id) => ({ value: id, label: `${KINGDOM_ARMS[id]?.name ?? id}${mountsOf(id).length ? "" : " (sans accessoires)"}` }))}
            value={picked}
            onValueChange={(value) => {
              setPicked(value ?? picked)
              setMounted({})
            }}
          />
          {mounts.length === 0 ? (
            <p className="ui-note" role="status">
              Cette arme n'a pas encore d'accessoires.
            </p>
          ) : (
            mounts.map((mount) => (
              <BaseSelect
                key={mount}
                label={MOUNT_LABELS[mount]}
                items={[{ value: "", label: STANDARD }, ...attachmentsFor(picked, mount).map(({ id, name }) => ({ value: id, label: name }))]}
                value={mounted[mount] ?? ""}
                onValueChange={(value) => setMounted((last) => ({ ...last, [mount]: value || undefined }))}
              />
            ))
          )}
          <Button variant="primary" disabled={starting || !picked || mounts.length === 0} onClick={() => void start()}>
            LANCER LA PARTIE AVEC CES ACCESSOIRES
          </Button>
        </Panel>
      )}
      <p className="ui-note">Les ROY reçus ici tombent sur la banque de développement.</p>
      <p className="ui-note" role="alert">
        Outils de développement : n’existent pas dans le jeu en ligne.
      </p>
      <ButtonPanel />
    </PageScreen>
  )
}

export default DevToolsScreen
