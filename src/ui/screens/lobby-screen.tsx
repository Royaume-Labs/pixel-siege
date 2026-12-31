import { useState } from "react"
import type { Settings } from "@/shared/types/settings"
import { Button } from "@/ui/components/button"
import { Heading } from "@/ui/components/heading"
import { Panel } from "@/ui/components/panel"
import { Squad } from "@/ui/components/squad"
import { TopNav, type Profile } from "@/ui/components/top-nav"
import { Screen, type KeyHint } from "@/ui/components/screen"
import { difficultyImage } from "@/ui/difficulty-image"
import { useEscape } from "@/ui/hooks/use-escape"
import type { Lobby } from "@/ui/hooks/use-lobby"
import { ChangelogScreen } from "@/ui/screens/changelog-screen"
import { SettingsScreen } from "@/ui/screens/settings-screen"

export interface LobbyScreenProps {
  lobby: Lobby
  profile?: Profile
  /** Follows the number of players. */
  difficulty: {
    id: string
    label: string
  }
  onStart: () => void
  settings: Readonly<Settings>
  onSettingsChange: (settings: Settings) => void
  chatKey: string
  /** The key of the voice chat, as bound. */
  voiceHint?: KeyHint
  onLeave: () => void
  /** Whether the theme of the menus is cut, and what cuts or restores it. */
  menuMuted?: boolean
  onMenuMusic?: () => void
}

/** Where the squad waits for the host to start, and comes back between runs. */
export const LobbyScreen = ({
  lobby,
  profile,
  difficulty,
  onStart,
  settings,
  onSettingsChange,
  chatKey,
  voiceHint,
  onLeave,
  menuMuted,
  onMenuMusic,
}: LobbyScreenProps) => {
  const [page, setPage] = useState<"settings" | "updates" | null>(null)
  useEscape(page ? undefined : onLeave)
  const back = () => setPage(null)
  const topNav = (onHome?: () => void) => (
    <TopNav
      profile={profile}
      onHome={onHome}
      onSettings={() => setPage("settings")}
      onUpdates={() => setPage("updates")}
      menuMuted={menuMuted}
      onMenuMusic={onMenuMusic}
    />
  )

  if (page === "settings") {
    return (
      <>
        {topNav(back)}
        <SettingsScreen settings={settings} onChange={onSettingsChange} onBack={back} />
      </>
    )
  }
  if (page === "updates") {
    return (
      <>
        {topNav(back)}
        <ChangelogScreen onBack={back} />
      </>
    )
  }

  return (
    <>
      <Squad names={Array.from({ length: lobby.players }, (_, slot) => (slot === 0 && lobby.host && profile ? profile.name : `Joueur ${slot + 1}`))} />
      <Screen
        label="Salon"
        className="lobby"
        hints={[
          { keys: chatKey, label: "Tchat" },
          ...(voiceHint ? [voiceHint] : []),
          { keys: "Échap", label: "Quitter" },
        ]}
      >
        <div className="lobby__column">
          <Heading level={1} title="SALON" subtitle={`${lobby.players} joueur${lobby.players > 1 ? "s" : ""}`} />
          <Panel className="lobby__difficulty">
            <img src={difficultyImage(difficulty.id)} alt="" />
            <p>
              Difficulté <strong>{difficulty.label}</strong>
            </p>
          </Panel>
          <Panel className="lobby__code">
            {lobby.host ? "Code d'invitation" : "En attente de l'hôte"}
            <strong>{lobby.code}</strong>
          </Panel>
          {lobby.host && (
            <Button autoFocus variant="primary" disabled={lobby.players < 2} onClick={onStart}>
              {lobby.players < 2 ? "IL FAUT 2 JOUEURS" : "LANCER LA PARTIE"}
            </Button>
          )}
          <Button className="ui-back" onClick={onLeave} autoFocus={!lobby.host}>
            QUITTER
          </Button>
        </div>
      </Screen>
      {topNav()}
    </>
  )
}
