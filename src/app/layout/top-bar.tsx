import { IconButton } from "@/components/ui/icon-button"
import { NavBar } from "@/components/navigation/nav-bar"
import { NotificationsButton } from "@/components/navigation/notifications-button"
import { ProfilePlate } from "@/components/navigation/profile-plate"
import { isScreenId, NAV_ITEMS } from "@/app/router/screens"
import { navigate, pathOf, useNavigation } from "@/app/router/navigation"
import { usePlayer } from "@/app/providers/player-provider"

/** The bar along the top: the brand, the screens centred on the window, the player. Every screen of the menus shows it. A band from edge to edge, its line unbroken. */
export const TopBar = () => {
  const { screen } = useNavigation()
  const player = usePlayer()
  return (
    <header className="relative z-(--z-bar) h-(--bar-height) shrink-0 border-b-2 border-line-strong bg-plate [filter:var(--px-lift)]">
      <div className="absolute inset-0 bg-dither" />
      <div className="relative grid h-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-16 px-20">
        <a
          href="/"
          aria-label="Accueil"
          className="flex h-full shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-[-4px]"
          onClick={(event) => {
            event.preventDefault()
            navigate("home")
          }}
        >
          <img
            src="/brand/logo-pixel-siege.png"
            alt=""
            className="h-32 w-[calc(128*var(--ui-unit))] object-contain object-left select-none"
            draggable={false}
          />
        </a>
        <NavBar
          label="Navigation principale"
          active={screen}
          items={NAV_ITEMS.map((item) => ({ id: item.id, href: pathOf(item.id), label: item.label }))}
          onSelect={(id) => {
            if (isScreenId(id)) navigate(id)
          }}
        />
        <div className="flex min-w-0 items-center gap-8 justify-self-end">
          <ProfilePlate name={player.profile.name} avatarUrl={player.profile.avatarUrl} roy={player.profile.roy} />
          <NotificationsButton
            notices={player.notifications}
            onOpen={(id) => {
              player.markRead(id)
              const notice = player.notifications.find((n) => n.id === id)
              if (notice?.link && isScreenId(notice.link)) navigate(notice.link)
            }}
            onReadAll={player.markAllRead}
          />
          <IconButton icon="gear" label="Paramètres" onClick={() => navigate("settings")} />
        </div>
      </div>
    </header>
  )
}
