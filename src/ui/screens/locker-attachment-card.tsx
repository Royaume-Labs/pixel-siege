/*
 * What is said of an attachment on the right of its tab: the mount, the name
 * of the attachment shown, a sentence on it, then what it changes on the
 * weapon and nothing else: each characteristic with its value before and
 * after, its arrow up in green for a gain, down in red for a loss. No mount
 * opened: how many are mounted and the way in; a mount opened with nothing
 * to show: the mount alone.
 */
import { attachmentOf, MOUNT_LABELS, type AttachmentDefinition, type AttachmentLoadout, type AttachmentMount } from "@/game/weapons/attachments"
import type { Tunes } from "@/game/data/stations"
import { formatNumber } from "@/ui/screens/hud-format"
import { changesOf, type Change } from "@/ui/screens/locker-attachment-wording"
import { weaponOf } from "@/ui/screens/locker-wording"

export interface LockerAttachmentCardProps {
  weapon: string
  mount: AttachmentMount | null
  /** The attachment shown, `null` when none is. */
  attachment: AttachmentDefinition | null
  /** What the weapon fights with, this attachment left out: its levels and its other attachments. */
  fought: Tunes
  /** What is mounted on the weapon, by mount: said when no mount is opened. */
  mounted: AttachmentLoadout
}

const NOTHING = "Rien de monté sur cet emplacement."
const CHOOSE = "Choisissez un emplacement pour voir ses accessoires."

/** How many attachments a weapon wears, as the player reads it. */
const wornLine = (mounted: AttachmentLoadout): string => {
  const count = Object.values(mounted).filter((id) => attachmentOf(id)).length

  return count === 0 ? "Aucun accessoire monté" : count === 1 ? "1 accessoire monté" : `${formatNumber(count)} accessoires montés`
}

/** One side of an attachment: a gain or a loss a line, its arrow, its value before and after. */
const side = (title: string, changes: readonly Change[]) => (
  <div>
    <h3 className="attachment-card__side ui-label m-0 mb-2">{title}</h3>
    <ul className="attachment-card__list m-0 list-none p-0">
      {changes.map(({ stat, label, before, after, gain }) => (
        <li
          key={stat}
          className={`grid grid-cols-[calc(12*var(--ui-unit))_minmax(0,1fr)_auto] items-baseline gap-8 border-b border-line py-3 text-[calc(14*var(--ui-unit))] leading-[1.3] last:border-b-0 ${
            gain ? "attachment-card__up text-success" : "attachment-card__down text-danger"
          }`}
        >
          <span aria-hidden="true">{gain ? "▲" : "▼"}</span>
          <span className="attachment-card__label font-semibold tracking-[var(--track)] uppercase">{label}</span>
          <span className="attachment-card__values font-mono text-[calc(13*var(--ui-unit))] text-text">{`${before} → ${after}`}</span>
        </li>
      ))}
    </ul>
  </div>
)

export const LockerAttachmentCard = ({ weapon, mount, attachment, fought, mounted }: LockerAttachmentCardProps) => {
  const row = weaponOf(weapon)
  const { gains, losses } = attachment && row ? changesOf(row, fought, attachment) : { gains: [], losses: [] }

  return (
    <aside className="attachment-card outfit-page__panel ui-panel flex flex-col gap-1 pt-8 pr-14 pb-10 pl-14" aria-label="Accessoire">
      <p className="attachment-card__mount m-0 text-[calc(12*var(--ui-unit))] font-semibold tracking-[var(--track-wide)] text-accent uppercase">
        {mount ? MOUNT_LABELS[mount] : "ACCESSOIRES"}
      </p>
      <p className="attachment-card__name ui-title text-[calc(28*var(--ui-unit))]">{attachment?.name ?? (mount ? "Aucun" : wornLine(mounted))}</p>
      <p className="ui-note m-0 text-[calc(14*var(--ui-unit))] leading-[1.3]">{attachment?.line ?? (mount ? NOTHING : CHOOSE)}</p>
      {attachment && (
        <div className="mt-1.5 grid gap-1.5">
          {side("Avantages", gains)}
          {side("Inconvénients", losses)}
        </div>
      )}
    </aside>
  )
}
