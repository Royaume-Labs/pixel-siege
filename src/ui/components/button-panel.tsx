/*
 * The button of the game as it is, shown whole for the owner: every state
 * side by side (the pointer and the keyboard cannot be held on a page), every
 * colour, both sizes, alone and in a row. Development alone: it comes with
 * the tools of development.
 */
import { Button } from "@/ui/components/button"
import { Panel } from "@/ui/components/panel"
import "@/ui/styles/button-panel.css"

/** The colours `Button` has. */
const COLOURS = [
  { id: "primary", label: "Primaire" },
  { id: "secondary", label: "Secondaire" },
  { id: "nav", label: "Navigation" },
] as const

/** The states, each forced beside the real ones. */
const STATES = [
  { id: "rest", label: "Au repos", forced: "" },
  { id: "hover", label: "Survolé", forced: "is-hover" },
  { id: "pressed", label: "Pressé", forced: "is-pressed" },
  { id: "focus", label: "Au clavier", forced: "is-focus" },
  { id: "disabled", label: "Désactivé", forced: "is-disabled" },
] as const

/** The button of the game, in every state, colour and size, alone and four together. */
export const ButtonPanel = () => {
  return (
    <Panel className="ui-tile button-panel" as="section" aria-label="Forme des boutons">
      <h2 className="ui-section">FORME DES BOUTONS</h2>
      <p className="ui-note">
        Le bouton du jeu : un bloc aux arêtes dures, claires en haut et à gauche, sombres en bas et à droite, posé sur une base. Pressé, il s’y enfonce et la
        lumière s’inverse.
      </p>
      <div className="button-panel__colours">
        {COLOURS.map((colour) => (
          <div key={colour.id} className="button-panel__colour">
            <span className="ui-label">{colour.label}</span>
            {STATES.map((state) => (
              <div key={state.id} className="button-panel__state">
                <span className="button-panel__state-label">{state.label}</span>
                <Button variant={colour.id} className={state.forced} disabled={state.id === "disabled"} aria-label={`${colour.label}, ${state.label}`}>
                  Jouer
                </Button>
                <Button
                  variant={colour.id}
                  size="small"
                  className={state.forced}
                  disabled={state.id === "disabled"}
                  aria-label={`${colour.label}, petit, ${state.label}`}
                >
                  Jouer
                </Button>
              </div>
            ))}
          </div>
        ))}
      </div>
      <span className="ui-label">Seul</span>
      <Button variant="primary">REPRENDRE MA PARTIE</Button>
      <span className="ui-label">Quatre ensemble</span>
      <div className="button-panel__row" role="group" aria-label="Quatre boutons ensemble">
        <Button variant="primary">REJOINDRE</Button>
        <Button>INVENTAIRE</Button>
        <Button>BESTIAIRE</Button>
        <Button size="small">RETOUR</Button>
      </div>
    </Panel>
  )
}
