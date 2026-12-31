/*
 * The ARME tab of the inventory: the RÉGLAGES tab of the casier's page of a
 * weapon, read only: the weapon in its skin on the stage, its card and its
 * bars on the right, the tiles of the workbench under. Nothing is sold here.
 */
import { tunesAt } from "@/game/data/progression"
import { TUNE_LEVELS, TUNES } from "@/game/data/stations"
import { withAttachments } from "@/game/weapons/attachments"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { HudWeapon } from "@/shared/types/hud"
import { useEffect, useRef, type CSSProperties } from "react"
import { Panel } from "@/ui/components/panel"
import { PreviewState } from "@/ui/components/preview-state"
import { StatBar } from "@/ui/components/stat-bar"
import { WardrobeStage } from "@/ui/components/wardrobe-stage"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { lockedAt } from "@/ui/screens/level-up-wording"
import { changeOf, weaponBars } from "@/ui/screens/locker-stats"
import { TuneTile } from "@/ui/screens/locker-tune-tile"
import { tuneCeiling, tuneLevel, tunesLine, tunesOfWeapon, weaponLine, weaponOf } from "@/ui/screens/locker-wording"

export interface InventoryWeaponProps {
  weapon: HudWeapon
  /** Level of the player, which opens the tunes; absent without a profile. */
  level?: number
  /** The weapon alone on its stage, turned by hand. Absent, the stage says the preview is unavailable. */
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
}

const tint = (color: string) => ({ "--rarity": color }) as CSSProperties

/** The picture of a preview is asked once the preview exists, not as it opens. */
const nothing = () => undefined

/**
 * The rarity of a weapon as the levels it opens say it: a rarity opens one
 * more level than its index, four at the most.
 */
const rarityOf = (tuneLevels: number) => tuneLevels - 1

export const InventoryWeapon = ({ weapon, level, createShowcase }: InventoryWeaponProps) => {
  const { id, skin, rarity, tunes, attachments, tuneLevels } = weapon
  const row = weaponOf(id)
  const model = useRef<HTMLCanvasElement>(null)
  const { preview, failed } = useLivePreview(createShowcase, model, nothing)
  // The bars follow what the weapon fights with: its levels and what is mounted on it.
  const fought = withAttachments(tunes, attachments)

  useEffect(() => {
    preview?.weapon(id, skin, attachments ?? {}).catch((cause: unknown) => console.error("Cannot show the weapon", cause))
  }, [preview, id, skin, attachments])

  return (
    <>
      <div className="weapon-page__stage">
        <WardrobeStage
          canvasRef={model}
          look="free"
          onLook={(yaw, pitch) => preview?.pose(yaw, pitch)}
          onRest={() => preview?.rest()}
          label="Aperçu de l’arme, à faire tourner en glissant"
        >
          <PreviewState state={createShowcase ? (failed ? "failed" : preview ? "ready" : "loading") : "failed"} />
        </WardrobeStage>
      </div>
      <div className="weapon-page__side">
        <aside className="outfit-page__panel ui-panel" style={tint(rarity.color)} aria-label="Arme">
          <dl className="skin-page__facts">
            <dt>Catégorie</dt>
            <dd>{row?.type}</dd>
            <dt>Rareté</dt>
            <dd>
              <b className="skin-shop__rarity">{rarity.name}</b>
            </dd>
            <dt>Niveaux</dt>
            <dd>{tunesLine(tunes, rarityOf(tuneLevels)) || "Aucun"}</dd>
          </dl>
          {row && <p className="ui-note">{weaponLine(row)}</p>}
        </aside>
        <Panel className="outfit-page__panel ui-panel weapon-page__stats" aria-label="Statistiques">
          {(row ? weaponBars(row, fought) : []).map((bar) => (
            <StatBar key={bar.label} {...bar} />
          ))}
        </Panel>
      </div>
      <div className="weapon-page__bottom">
        <div className="ui-card-grid weapon-cards" role="group" aria-label="Réglages">
          {tunesOfWeapon(id).map((stat) => {
            const heldLevel = tunes[stat] ?? 0
            const opened = tuneLevel(stat)

            return (
              <TuneTile
                key={stat}
                name={TUNES[stat].name}
                level={heldLevel}
                levels={TUNE_LEVELS}
                change={changeOf(id, fought, stat)}
                locked={opened !== undefined && level !== undefined && !tunesAt(level).includes(stat) ? lockedAt(opened) : undefined}
                full={heldLevel >= tuneLevels ? tuneCeiling(rarityOf(tuneLevels)) : undefined}
              />
            )
          })}
        </div>
      </div>
    </>
  )
}
