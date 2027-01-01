import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const RUNNER_ZOMBIE: ZombieSpec = {
  hp: 160,
  speed: 5.6,
  dmg: 7,
  radius: 0.4,
  score: 130,
  lore: {
    description: "Un infecté encore souple. Il couvre la distance avant que vous ayez rechargé.",
    behaviour: "Sprinte sur le joueur et enchaîne des coups courts.",
    abilities: ["Court à quatre pattes quand ses jambes sautent."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_claw_right: ["Griffe droite", "Un coup très rapide du bras droit."],
      attack_claw_left: ["Griffe gauche", "Un coup très rapide du bras gauche."],
      attack_bite: ["Morsure", "Une morsure au passage."],
      attack_knee: ["Coup de genou", "Vous repousse d’un pas."],
      attack_flurry: ["Rafale", "Une série de coups frénétiques."],
    },
  },
  attacks: [
    blow("attack_claw_right", 0.5),
    blow("attack_claw_left", 0.5),
    blow("attack_bite", 0.55, { damage: 1.3, push: 0 }),
    blow("attack_knee", 0.6, { push: 1.2 }),
    blow("attack_flurry", 1.3, { damage: 1.8 }),
  ],
}

export const SCREAMER_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Son cri vous traverse avant qu’il n’arrive.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_shriek: ["Hurlement", "Le choc vous repousse."],
      attack_screech_leap: ["Bond hurlant", "Il se jette sur vous."],
      attack_claw_frenzy: ["Griffes folles", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_shriek", 2.4, { damage: 0.7, push: 2, reach: 3 }),
    blow("attack_screech_leap", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_claw_frenzy", 1.8, { damage: 1.1 }),
  ],
}

export const FLESHY_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "La chair à vif, il avance sans rien sentir.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_flesh_bite: ["Morsure vorace", "Une morsure."],
      attack_raw_claws: ["Griffes à vif", "Une série de coups rapides."],
      attack_sinew_whip: ["Fouet de tendons", "Frappe plus loin qu’on ne le croit."],
    },
  },
  attacks: [
    blow("attack_flesh_bite", 1.4, { damage: 1.3, push: 0 }),
    blow("attack_raw_claws", 1.8, { damage: 1.1 }),
    blow("attack_sinew_whip", 1.9, { reach: 2.2 }),
  ],
}

export const LACERATED_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Lardé de plaies, il se déchaîne à la moindre odeur de sang.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_torn_claws: ["Griffes déchirées", "Une série de coups rapides."],
      attack_bleeding_pounce: ["Bond sanglant", "Il se jette sur vous."],
      attack_ragged_bite: ["Morsure en lambeaux", "Une morsure."],
    },
  },
  attacks: [
    blow("attack_torn_claws", 1.8, { damage: 1.1 }),
    blow("attack_bleeding_pounce", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_ragged_bite", 1.4, { damage: 1.3, push: 0 }),
  ],
}

export const PUTRID_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Il pourrit sur pied et l’air se gâte autour de lui.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_rot_vomit: ["Vomi de pourriture", "Un jet continu à courte distance."],
      attack_stench_burst: ["Bouffée fétide", "Une explosion tout autour de lui."],
      attack_putrid_bite: ["Morsure putride", "Une morsure."],
    },
  },
  attacks: [
    blow("attack_rot_vomit", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_stench_burst", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_putrid_bite", 1.4, { damage: 1.3, push: 0 }),
  ],
}

export const BONY_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Plus d’os que de chair, et il s’en sert comme d’armes.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_bone_throw: ["Lancer d’os", "Un projectile, à quelques pas."],
      attack_bone_claws: ["Griffes d’os", "Une série de coups rapides."],
      attack_bone_uppercut: ["Uppercut osseux", "Vous envoie en l’air."],
    },
  },
  attacks: [
    blow("attack_bone_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_bone_claws", 1.8, { damage: 1.1 }),
    blow("attack_bone_uppercut", 1.4, { damage: 1.3, launch: 9 }),
  ],
}

export const CRAWLING_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Sans jambes, il rase le sol là où on ne regarde pas.",
    behaviour: "Rampe vite et vise les jambes.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_ankle_bite: ["Morsure aux chevilles", "Une morsure."],
      attack_double_grab: ["Double saisie", "Il vous agrippe."],
      attack_crawl_leap: ["Bond rampant", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_ankle_bite", 1.3, { damage: 1.3, push: 0 }),
    blow("attack_double_grab", 1.5, { damage: 1.4, push: 0, reach: 0.8 }),
    blow("attack_crawl_leap", 1.6, { push: 2.4, reach: 1.8 }),
  ],
}

export const BLIND_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Il ne voit rien et frappe au son, à l’aveugle.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_blind_flail: ["Moulinets aveugles", "Une série de coups rapides."],
      attack_sound_lunge: ["Ruée au son", "Il se jette sur vous."],
      attack_blind_ram: ["Coup de tête aveugle", "Un coup de tête sec."],
    },
  },
  attacks: [
    blow("attack_blind_flail", 1.8, { damage: 1.1 }),
    blow("attack_sound_lunge", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_blind_ram", 1.4, { push: 2 }),
  ],
}

export const BLOATED_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Gonflé de bile, chaque pas menace de le faire éclater.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_belly_flop: ["Plat ventral", "Frappe le sol : l’onde vous soulève."],
      attack_bile_vomit: ["Jet de bile", "Un jet continu à courte distance."],
      attack_gut_burst: ["Éclatement", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_belly_flop", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_bile_vomit", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_gut_burst", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const SKINNED_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "La peau arrachée, la rage intacte.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_flayed_frenzy: ["Frénésie", "Une série de coups rapides."],
      attack_skinless_bite: ["Morsure nue", "Une morsure."],
      attack_flayed_lunge: ["Ruée écorchée", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_flayed_frenzy", 1.8, { damage: 1.1 }),
    blow("attack_skinless_bite", 1.4, { damage: 1.3, push: 0 }),
    blow("attack_flayed_lunge", 1.6, { push: 2.4, reach: 1.8 }),
  ],
}

export const EGG_SACS_ZOMBIE: ZombieSpec = {
  hp: 280,
  speed: 3.3,
  dmg: 10,
  radius: 0.46,
  score: 120,
  lore: {
    description: "Des poches d’œufs pendent à son dos.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_sac_burst: ["Poche éclatée", "Une explosion tout autour de lui."],
      attack_egg_throw: ["Lancer d’œufs", "Un projectile, à quelques pas."],
      attack_heavy_rush: ["Ruée pesante", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_sac_burst", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_egg_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_heavy_rush", 2, { push: 2.4, reach: 1.8 }),
  ],
}
