import { IconButton } from "@/components/ui/icon-button"
import { Menu } from "@/components/ui/menu"
import { entry, groupLabel, separator, type MenuLine } from "@/components/ui/menu-entry"

export interface Notice {
  id: string
  kind: "release" | "gift" | "level-up" | "quest" | "boost"
  title: string
  detail: string
  read: boolean
}

export interface NotificationsButtonProps {
  notices: readonly Notice[]
  onOpen: (id: string) => void
  onReadAll: () => void
}

const ICONS = { release: "news", gift: "bag", "level-up": "bolt", quest: "check", boost: "clock" } as const

/** The bell of the top bar: what happened since the last visit, a line a piece of news. */
export const NotificationsButton = ({ notices, onOpen, onReadAll }: NotificationsButtonProps) => {
  const unread = notices.filter((notice) => !notice.read).length
  const lines: readonly MenuLine[] = [
    groupLabel(unread > 0 ? `${unread} non lue(s)` : "Notifications"),
    ...notices.map((notice) =>
      entry({
        id: notice.id,
        label: <span className={notice.read ? "text-text-dim" : "text-text"}>{notice.title}</span>,
        description: notice.detail,
        icon: ICONS[notice.kind],
        onSelect: () => onOpen(notice.id),
      }),
    ),
    separator(),
    entry({ id: "read-all", label: "Tout marquer comme lu", onSelect: onReadAll, disabled: unread === 0 }),
  ]
  return (
    <Menu
      className="min-w-440"
      lines={lines}
      align="end"
      trigger={
        <IconButton
          icon="bell"
          label={unread > 0 ? `Notifications, ${unread} non lue(s)` : "Notifications"}
          badge={
            unread > 0 ? (
              <span className="text-text-on-siege px-block absolute top-2 right-2 flex h-16 min-w-16 items-center justify-center px-4 font-pixel text-2xs leading-none [--px-fill:var(--color-siege)] [--px-line:var(--color-siege-bright)] px-notch">
                {unread}
              </span>
            ) : null
          }
        />
      }
    />
  )
}
