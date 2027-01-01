import type { Release } from "@/types/releases"

export const CURRENT_VERSION = "0.6.0"

export const RELEASES: readonly Release[] = [
  {
    version: "0.6.0",
    date: "2026-12-29",
    sections: [
      {
        kind: "highlights",
        title: "À retenir",
        bullets: [
          "Les caisses arrivent à la boutique : Coffre Royaume, Noble et Royal.",
          "Trois classes équipables, la deuxième au niveau 10, la troisième au niveau 20.",
          "Les quêtes quotidiennes se renouvellent toutes les 24 heures.",
        ],
      },
      {
        kind: "features",
        title: "Nouveautés",
        bullets: [
          "Les accessoires se montent sur les armes : optique, bouche, canon, sous-canon, chargeur, crosse, laser, poignée.",
          "Les réglages de l'établi s'achètent depuis le casier.",
          "Fins de tir : douze coloris à porter sur chaque arme.",
          "Boosts d'XP de 30 minutes, 1 heure et 3 heures.",
        ],
      },
      {
        kind: "fixes",
        title: "Corrections",
        bullets: [
          "Le pistolet ne recharg plus deux fois quand on le ramasse.",
          "Le roi zombie ne retombe plus hors de son trône à la vague 500.",
          "Le code d'invitation s'écrit en majuscules dans le salon.",
        ],
      },
      {
        kind: "balance",
        title: "Équilibrage",
        bullets: [
          "Le Zombie blindé perd 8 % de points de vie au-dessus de la moitié de sa vie.",
          "Le prix des réglages baisse de 10 % sur les armes légendaires.",
          "Les coffres du quartier militaire donnent moins de munitions, plus de grenades.",
        ],
      },
    ],
  },
  {
    version: "0.5.2",
    date: "2026-12-24",
    sections: [
      {
        kind: "highlights",
        title: "À retenir",
        bullets: ["Un bouclier se garde avec sa fraction d'une vague à l'autre.", "Le vestiaire montre seulement ce que vous possédez."],
      },
      {
        kind: "features",
        title: "Nouveautés",
        bullets: [
          "Skins complets : jusqu'à 30 % de moins sur les plus communs.",
          "Le laser de l'accessoire ne s'affiche que quand son porteur reste immobile.",
        ],
      },
      {
        kind: "fixes",
        title: "Corrections",
        bullets: ["L'écran de pause reprend la souris avec Échap.", "Les cadeaux offerts se disent une seule fois sur l'accueil."],
      },
    ],
  },
  {
    version: "0.5.1",
    date: "2026-12-18",
    sections: [
      {
        kind: "features",
        title: "Nouveautés",
        bullets: ["Une pièce de skin s'achète depuis la page du skin.", "Le profil Discord montre la tenue portée."],
      },
      {
        kind: "balance",
        title: "Équilibrage",
        bullets: ["Le tricolore du badge des gilets jaunes garde son rouge."],
      },
    ],
  },
  {
    version: "0.5.0",
    date: "2026-12-12",
    sections: [
      {
        kind: "highlights",
        title: "À retenir",
        bullets: ["La carte du royaume est refaite : quartiers, cathédrale, zone industrielle."],
      },
      {
        kind: "features",
        title: "Nouveautés",
        bullets: [
          "Douze joueurs par partie, une salle d'attente avec code.",
          "Vision nocturne à la vague 100.",
          "Le HUD se met à l'échelle que vous choisissez.",
        ],
      },
      {
        kind: "fixes",
        title: "Corrections",
        bullets: ["Les zombies ne traversent plus les remparts.", "Les mains du soldat suivent l'arme portée."],
      },
    ],
  },
]

export const latestRelease = RELEASES[0] as Release
