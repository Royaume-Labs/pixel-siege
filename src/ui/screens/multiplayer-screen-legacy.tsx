import { useState, type FormEvent } from "react"
import { Heading } from "@/ui/components/heading"
import { Panel } from "@/ui/components/panel"
import { Button } from "@/ui/components/button"
import { Screen } from "@/ui/components/screen"
import { TextField } from "@/ui/components/text-field"
import { useEscape } from "@/ui/hooks/use-escape"
import { useRooms } from "@/ui/hooks/use-rooms"
import { EntryMenu } from "@/ui/screens/entry-menu"
import { sinceWording, stateWording } from "@/ui/screens/rooms-wording"
import type { MultiplayerScreenProps } from "@/ui/screens/multiplayer-screen"

/*
 * The multiplayer menu as it was before the tiles: a list of three ways,
 * then one screen each. Kept whole, unused, so the owner can come back to
 * it: render this `MultiplayerScreen` in place of the one in
 * multiplayer-screen.tsx.
 */

type Page = "menu" | "host" | "code" | "games"

const formatNumber = new Intl.NumberFormat("fr-FR").format

/**
 * The games of the server, as Minecraft lays them out: a menu, then one
 * screen for each way in. A private game is joined by its code alone, which
 * a player gives to whom they want; every game is listed for all, and the
 * games belong to the server, never to the player who opened them.
 */
export const MultiplayerScreen = ({ onHost, onJoin, previousCode = "", onBack }: MultiplayerScreenProps) => {
  const [page, setPage] = useState<Page>("menu")
  const back = () => setPage("menu")

  if (page === "host") return <HostPage onHost={onHost} onBack={back} />
  if (page === "code") return <CodePage onJoin={onJoin} previousCode={previousCode} onBack={back} />
  if (page === "games") return <GamesPage onJoin={onJoin} onBack={back} />

  return (
    <EntryMenu
      label="Multijoueur"
      title="MULTIJOUEUR"
      subtitle="Opération en escouade"
      onBack={onBack}
      briefing={false}
      entries={[
        {
          label: "HÉBERGER UNE PARTIE",
          brief: "Vous ouvrez le salon : privé, rejoint par son code seul, ou public, ouvert à tous.",
          onSelect: onHost ? () => setPage("host") : undefined,
        },
        { label: "REJOINDRE PAR CODE", brief: "Un ami vous a donné le code de sa partie : c'est ici.", onSelect: onJoin ? () => setPage("code") : undefined },
        {
          label: "LES PARTIES",
          brief: "Publiques ou privées : qui y joue, depuis quand, en pause ou non. Reprenez la vôtre d’un clic.",
          onSelect: () => setPage("games"),
        },
      ]}
    />
  )
}

/** A game of one's own, private unless said otherwise. */
const HostPage = ({ onHost, onBack }: Pick<MultiplayerScreenProps, "onHost" | "onBack">) => {
  const [open, setOpen] = useState(false)

  useEscape(onBack)

  return (
    <Screen label="Héberger une partie" className="menu-screen" hints={[{ keys: "Échap", label: "Retour" }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="HÉBERGER" subtitle="Votre salon, vos règles" />
        <p className="ui-note">Qui peut rejoindre votre partie ?</p>
        <div className="rooms__privacy" role="group" aria-label="Visibilité de la partie">
          <Button aria-pressed={!open} onClick={() => setOpen(false)}>
            PRIVÉE
          </Button>
          <Button aria-pressed={open} onClick={() => setOpen(true)}>
            PUBLIQUE
          </Button>
        </div>
        <p className="ui-note">
          {open
            ? "Tout le monde la voit dans la liste des parties et peut la rejoindre."
            : "Tout le monde la voit dans la liste des parties, sans son code : seules les personnes à qui vous le donnez la rejoignent."}
        </p>
        <Button variant="primary" disabled={!onHost} onClick={() => onHost?.(open)}>
          HÉBERGER
        </Button>
      </div>
    </Screen>
  )
}

/** The code a friend gave. */
const CodePage = ({ onJoin, previousCode = "", onBack }: Pick<MultiplayerScreenProps, "onJoin" | "previousCode" | "onBack">) => {
  const [code, setCode] = useState(previousCode)
  const trimmed = code.trim().toUpperCase()
  const again = trimmed === previousCode

  useEscape(onBack)

  const handleJoin = (event: FormEvent) => {
    event.preventDefault()
    if (trimmed) onJoin?.(trimmed)
  }

  return (
    <Screen label="Rejoindre par code" className="menu-screen" hints={[{ keys: "Échap", label: "Retour" }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="REJOINDRE" subtitle="Le code de la partie" />
        <form className="menu-screen__join" onSubmit={handleJoin}>
          <TextField label="Code de la partie" value={code} onChange={(event) => setCode(event.target.value)} />
          <Button type="submit" variant="primary" disabled={!onJoin || !trimmed}>
            {again ? "REPRENDRE" : "REJOINDRE"}
          </Button>
        </form>
        <p className="ui-note">Cinq caractères, donnés par l’hôte de la partie.</p>
      </div>
    </Screen>
  )
}

/**
 * Every game of the server: anybody's to look at, the ones of this browser to
 * come back to. A private game keeps its code from whoever never played in it.
 */
const GamesPage = ({ onJoin, onBack }: Pick<MultiplayerScreenProps, "onJoin" | "onBack">) => {
  const { rooms, failed } = useRooms()
  const now = Date.now()

  useEscape(onBack)

  return (
    <Screen label="Les parties" className="menu-screen" hints={[{ keys: "Échap", label: "Retour" }]}>
      <div className="menu-screen__column menu-screen__column--page">
        <Heading title="LES PARTIES" subtitle="Publiques ou privées, toutes ici" />
        {rooms.length === 0 ? (
          <Panel className="menu-screen__brief">
            <p>{failed ? "Impossible de lire la liste des parties." : "Aucune partie pour le moment. Hébergez la vôtre."}</p>
          </Panel>
        ) : (
          <ul className="rooms" aria-label="Les parties">
            {rooms.map((room) => {
              const { code } = room

              return (
                <li key={room.id} className="rooms__room">
                  <span className="rooms__code">{code ?? "PRIVÉE"}</span>
                  <span className="rooms__detail">
                    <b>
                      {formatNumber(room.players)} / {formatNumber(room.max)}
                    </b>{" "}
                    joueurs · {stateWording(room)}
                    {room.underway && room.since !== null && ` · ${sinceWording(room.since, now)}`}
                  </span>
                  {code ? (
                    <Button size="small" disabled={!onJoin} onClick={() => onJoin?.(code)}>
                      {room.mine ? "REPRENDRE" : "REJOINDRE"}
                    </Button>
                  ) : (
                    <span className="rooms__detail">par code</span>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </Screen>
  )
}
