/*
 * A tile of the casier with the weapons of a class on it, as every home has
 * one: the main weapon and the sidearm in front of it, in their skins,
 * turning while the pointer is on the tile and coming back when it leaves.
 * Without a weapon to show, a padlock; where the game could not draw, the
 * picture of the weapon. A class not in use is greyed, lit again under the
 * pointer.
 */
import { useEffect, useRef, useState, type ReactNode } from "react"
import { armIcon, KINGDOM_ARMS } from "@/game/data/kingdom-arms"
import type { ModelShowcase } from "@/game/render/model-showcase"
import type { AttachmentLoadout } from "@/game/weapons/attachments"
import { HomeTile } from "@/ui/components/home-tile"
import { PadlockIcon } from "@/ui/components/padlock-icon"
import { useLivePreview } from "@/ui/hooks/use-live-preview"
import { useTurntable } from "@/ui/hooks/use-turntable"

export interface WeaponTileProps {
  title: string
  description: string
  /** Said in a tag at the top right of the tile. */
  tag?: string
  /** The weapons shown, in the skins worn on them and with what is mounted on them, as a run draws them; the sidearm in front of the main one. Absent, the tile shows a padlock. */
  weapons?: {
    main: {
      id: string
      skin: string
      attachments?: AttachmentLoadout
    }
    side?: {
      id: string
      skin: string
      attachments?: AttachmentLoadout
    }
  }
  createShowcase?: (canvas: HTMLCanvasElement) => Promise<ModelShowcase>
  /** Greyed as a class not in use; the pointer lights it. */
  quiet?: boolean
  disabled?: boolean
  onClick: () => void
  /** The button of the tile, at its bottom; given, the way in is the picture and the title alone. */
  action?: ReactNode
}

/** The picture of a preview is asked once the preview exists, not as it opens. */
const nothing = () => undefined

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true

export const WeaponTile = ({ title, description, tag, weapons, createShowcase, quiet = false, disabled, onClick, action }: WeaponTileProps) => {
  const canvas = useRef<HTMLCanvasElement>(null)
  /** The pointer, or the focus, is on the tile: its weapons are the ones turning. */
  const [over, setOver] = useState(false)
  const { preview, failed } = useLivePreview(weapons ? createShowcase : undefined, canvas, nothing)
  useTurntable(over && !!preview && !failed && !reducedMotion(), (angle) => preview?.turn(angle))

  useEffect(() => {
    if (!preview || !weapons) return

    const error = (cause: unknown) => console.error("Cannot show the weapons", cause)

    if (weapons.side) {
      preview.weapons(weapons.main.id, weapons.main.skin, weapons.side.id, weapons.side.skin, weapons.main.attachments, weapons.side.attachments).catch(error)
    } else preview.weapon(weapons.main.id, weapons.main.skin, weapons.main.attachments).catch(error)
  }, [preview, weapons])

  return (
    <HomeTile
      className={quiet ? "ui-home-tile--quiet" : undefined}
      title={title}
      description={description}
      tag={tag}
      button={{
        disabled,
        onClick,
        onPointerEnter: () => setOver(true),
        onPointerLeave: () => setOver(false),
        onFocus: () => setOver(true),
        onBlur: () => setOver(false),
      }}
      action={action}
      stage={
        weapons ? (
          <>
            <canvas ref={canvas} />
            {failed && <img className="locker-tile__icon" src={armIcon(KINGDOM_ARMS[weapons.main.id]?.model ?? weapons.main.id)} alt="" />}
          </>
        ) : (
          <span className="locker-tile__lock">
            <PadlockIcon />
          </span>
        )
      }
    />
  )
}
