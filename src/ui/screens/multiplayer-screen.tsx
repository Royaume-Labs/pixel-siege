/*
 * MULTIJOUEUR: the ways into a squad game as the ways into the shop, a large
 * tile each on the home, the public games of the server listed on the third.
 *
 * The screen that came before is kept in multiplayer-screen-legacy.tsx.
 */
import { useState, type FormEvent } from "react"
import { Button } from "@/ui/components/button"
import { HomeTile } from "@/ui/components/home-tile"
import { PageScreen } from "@/ui/components/page-screen"
import { OptionGroup } from "@/ui/components/option-group"
import { TextField } from "@/ui/components/text-field"
import { useRooms } from "@/ui/hooks/use-rooms"
import { formatNumber } from "@/ui/screens/hud-format"
import { stateWording } from "@/ui/screens/rooms-wording"

export interface MultiplayerScreenProps {
  /** Host a game anybody can join, or one joined by its code only. */
  onHost?: (open: boolean) => void
  onJoin?: (code: string) => void
  /** Code of the game played last, offered to come back to it. */
  previousCode?: string
  onBack: () => void
}

/** The game's radio for who joins: by the code alone, or listed for all. */
const PRIVACY = [
  { value: "private", label: "Privé" },
  { value: "public", label: "Public" },
]

/** The public games open, said shortly over their list: the rows say the rest. */
const crowdWording = (rooms: number): string => {
  if (rooms === 0) return "Aucun salon public"

  return `${formatNumber(rooms)} salon${rooms > 1 ? "s" : ""} public${rooms > 1 ? "s" : ""}`
}

export const MultiplayerScreen = ({ onHost, onJoin, previousCode = "", onBack }: MultiplayerScreenProps) => {
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState(previousCode)
  const { rooms, failed } = useRooms()
  const publicRooms = rooms.filter((room) => room.open && room.code)

  const trimmed = code.trim().toUpperCase()
  const again = trimmed !== "" && trimmed === previousCode

  const handleJoin = (event: FormEvent) => {
    event.preventDefault()
    if (trimmed) onJoin?.(trimmed)
  }

  return (
    <PageScreen title="MULTIJOUEUR" subtitle="Opération en escouade" full onBack={onBack}>
      <div className="shop__sections multiplayer__sections">
        <HomeTile
          as="article"
          title="HÉBERGER"
          description="Votre salon, vos règles."
          tag={!onHost ? "Bientôt" : undefined}
          action={
            <Button variant="primary" disabled={!onHost} onClick={() => onHost?.(open)}>
              CRÉER LE SALON
            </Button>
          }
        >
          <OptionGroup
            legend="Visibilité de la partie"
            options={PRIVACY}
            value={open ? "public" : "private"}
            onChange={(value) => setOpen(value === "public")}
          />
        </HomeTile>
        <HomeTile
          as="article"
          title="REJOINDRE"
          description="Entrez le code donné par l’hôte."
          tag={!onJoin ? "Bientôt" : undefined}
          action={
            <Button type="submit" form="multiplayer-join" variant="primary" disabled={!onJoin || !trimmed}>
              {again ? "REPRENDRE LE SALON" : "REJOINDRE"}
            </Button>
          }
        >
          <form id="multiplayer-join" className="multiplayer__join" onSubmit={handleJoin}>
            <TextField label="Code de la partie" placeholder="CODE" value={code} onChange={(event) => setCode(event.target.value)} />
          </form>
        </HomeTile>
        <HomeTile
          as="section"
          className="multiplayer__games"
          aria-label="Les parties publiques"
          title="LES PARTIES"
          description={<span className="multiplayer__crowd">{crowdWording(publicRooms.length)}</span>}
          action={
            publicRooms.length === 0 && !failed ? (
              <Button disabled={!onHost} onClick={() => onHost?.(true)}>
                CRÉER UN SALON PUBLIC
              </Button>
            ) : undefined
          }
        >
          {publicRooms.length === 0 ? (
            <p className="ui-section multiplayer__empty">{failed ? "Impossible de lire la liste des parties." : "Aucune partie"}</p>
          ) : (
            <ul className="rooms" aria-label="Les parties">
              {publicRooms.map((room) => (
                <li key={room.id} className="rooms__room">
                  <span className="rooms__detail">
                    {formatNumber(room.players)} / {formatNumber(room.max)} · {stateWording(room)}
                  </span>
                  <Button size="small" disabled={!onJoin} onClick={() => onJoin?.(room.code!)}>
                    REJOINDRE
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </HomeTile>
      </div>
    </PageScreen>
  )
}
