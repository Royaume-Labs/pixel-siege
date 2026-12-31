import type { BindableAction } from "@/shared/constants/controls"

/** Rebindable actions by group, in the order they are listed. */
export const CONTROL_GROUPS: {
  title: string
  actions: [BindableAction, string][]
}[] = [
  {
    title: "DÉPLACEMENT",
    actions: [
      ["move-forward", "Avancer, deux fois pour la roulade"],
      ["move-backward", "Reculer, deux fois pour la roulade"],
      ["move-left", "Aller à gauche, deux fois pour glisser"],
      ["move-right", "Aller à droite, deux fois pour glisser"],
      ["jump", "Sauter, deux fois pour le super saut"],
      ["dash", "Boost, maintenir pour sprinter"],
      ["slide", "Glisser ou s’accroupir"],
    ],
  },
  {
    title: "COMBAT",
    actions: [
      ["fire", "Tirer"],
      ["aim", "Viser"],
      ["reload", "Recharger"],
      ["interact", "Ramasser une arme, ouvrir un coffre"],
      ["use-station", "Utiliser une station (acheter, améliorer, appeler la vague)"],
      ["drop-weapon", "Déposer l’arme en main"],
      ["throw-grenade", "Prendre une grenade"],
      ["use-medkit", "Utiliser un soin"],
      ["gesture-fist-bump", "Geste : check"],
      ["gesture-taunt", "Geste : provocation"],
      ["switch-weapon", "Arme suivante"],
    ],
  },
  {
    title: "ARMES",
    actions: [
      ["weapon-1", "L’arme principale"],
      ["weapon-2", "L’arme de poing"],
    ],
  },
  {
    title: "COMMUNICATION",
    actions: [
      ["open-chat", "Ouvrir le tchat"],
      ["push-to-talk", "Appuyer pour parler"],
      ["toggle-voice", "Activer le tchat vocal"],
      ["show-players", "Liste des joueurs (maintenir)"],
    ],
  },
  {
    title: "DIVERS",
    actions: [
      ["toggle-view", "Vue 1re / 3e personne"],
      ["toggle-audio", "Couper le son"],
      ["toggle-night-vision", "Vision nocturne"],
      ["toggle-pause", "Pause (Échap aussi)"],
      ["open-map", "Ouvrir la carte en grand"],
    ],
  },
]
