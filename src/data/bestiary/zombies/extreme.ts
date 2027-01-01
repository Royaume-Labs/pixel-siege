import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const MUTANT_ZOMBIE: ZombieSpec = {
  hp: 2000,
  speed: 2.6,
  dmg: 24,
  radius: 0.95,
  score: 420,
  heavy: true,
  lore: {
    description: "La mutation a triplé sa masse. Chacun de ses pas fait trembler le pavé.",
    behaviour: "Charge en galop et frappe de tout son poids.",
    abilities: ["Sous la moitié de sa vie, il ne porte plus que les coups qui projettent."],
    resistances: ["Très grande réserve de vie."],
    spawn: "Sort de terre, rarement.",
    blows: {
      punch_right: ["Poing droit", "Un direct qui repousse."],
      punch_left: ["Poing gauche", "Un direct qui repousse."],
      backhand: ["Revers", "Vous balaie loin de lui."],
      uppercut: ["Uppercut", "Vous projette à plus de deux mètres de haut."],
      ground_slam: ["Choc au sol", "Une onde de choc à large portée qui soulève."],
      stomp: ["Piétinement", "Le sol se dérobe sous vous."],
    },
  },
  attacks: [
    blow("punch_right", 1.3, { push: 1.6 }),
    blow("punch_left", 1.3, { push: 1.6 }),
    blow("backhand", 1.3, { push: 3.2 }),
    blow("uppercut", 1.4, { damage: 1.4, launch: 11.2 }),
    blow("ground_slam", 2, { damage: 1.2, launch: 7, reach: 1.8 }),
    blow("stomp", 1.4, { launch: 4, reach: 0.8 }),
  ],
}

export const GRAVEL_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Un géant de gravats soudés.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_gravel_throw: ["Jet de gravats", "Un projectile, à quelques pas."],
      attack_stone_whirl: ["Tourbillon de pierres", "Il tourne sur lui-même et balaie autour."],
      attack_shrapnel: ["Mitraille", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_gravel_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_stone_whirl", 1.8, { push: 2, reach: 1 }),
    blow("attack_shrapnel", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const METAMORPH_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Son corps change de forme à chaque pas.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_tentacle_slam: ["Choc de tentacule", "Frappe plus loin qu’on ne le croit."],
      attack_tentacle_whirl: ["Moulinet de tentacules", "Il tourne sur lui-même et balaie autour."],
      attack_morph_grab: ["Saisie mouvante", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_tentacle_slam", 1.9, { reach: 2.2 }),
    blow("attack_tentacle_whirl", 1.8, { push: 2, reach: 1 }),
    blow("attack_morph_grab", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const POLYMORPH_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Une masse de chair qui hésite entre plusieurs corps.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_flesh_whip: ["Fouet de chair", "Frappe plus loin qu’on ne le croit."],
      attack_mass_slam: ["Choc de masse", "Frappe le sol : l’onde vous soulève."],
      attack_mass_whirl: ["Tournoiement", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_flesh_whip", 1.9, { reach: 2.2 }),
    blow("attack_mass_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_mass_whirl", 1.8, { push: 2, reach: 1 }),
  ],
}

export const NECROTIC_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "La mort elle-même semble parler à travers lui.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_death_bolt: ["Trait de mort", "Un projectile, à quelques pas."],
      attack_raise_dead: ["Appel des morts", "Une invocation qui vous atteint à distance."],
      attack_rot_bite: ["Morsure nécrosée", "Une morsure."],
    },
  },
  attacks: [
    blow("attack_death_bolt", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_raise_dead", 3, { reach: 3 }),
    blow("attack_rot_bite", 1.4, { damage: 1.3, push: 0 }),
  ],
}

export const HORNED_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Des cornes lui ont percé le crâne.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_horn_charge: ["Charge à cornes", "Il se jette sur vous."],
      attack_horn_toss: ["Coup de cornes", "Vous envoie en l’air."],
      attack_horn_butt: ["Coup de front", "Un coup de tête sec."],
    },
  },
  attacks: [
    blow("attack_horn_charge", 2, { push: 2.4, reach: 1.8 }),
    blow("attack_horn_toss", 1.4, { damage: 1.3, launch: 9 }),
    blow("attack_horn_butt", 1.4, { push: 2 }),
  ],
}

export const INSECTOID_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Des faux de mante à la place des mains.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_scythe_flurry: ["Rafale de faux", "Une série de coups rapides."],
      attack_mantis_leap: ["Bond de mante", "Il se jette sur vous."],
      attack_acid_spit: ["Crachat d’acide", "Un jet continu à courte distance."],
    },
  },
  attacks: [
    blow("attack_scythe_flurry", 1.8, { damage: 1.1 }),
    blow("attack_mantis_leap", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_acid_spit", 2.3, { damage: 1.2, reach: 2 }),
  ],
}

export const CAVE_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Sorti des grottes, armé de pure force.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_cave_smash: ["Écrasement", "Frappe le sol : l’onde vous soulève."],
      attack_boulder_throw: ["Lancer de rocher", "Un projectile, à quelques pas."],
      attack_cave_charge: ["Charge primitive", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_cave_smash", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_boulder_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_cave_charge", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const CORAL_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Le corail a bâti son récif sur son dos.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_coral_spike: ["Pointe de corail", "Un projectile, à quelques pas."],
      attack_brine_jet: ["Jet de saumure", "Un jet continu à courte distance."],
      attack_reef_burst: ["Éclat du récif", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_coral_spike", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_brine_jet", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_reef_burst", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const LITHIC_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Un colosse de pierre qui marche.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_stone_hurl: ["Jet de pierre", "Un projectile, à quelques pas."],
      attack_landslide: ["Éboulement", "Frappe le sol : l’onde vous soulève."],
      attack_tremor_stomp: ["Secousse", "Frappe le sol : l’onde vous soulève."],
    },
  },
  attacks: [
    blow("attack_stone_hurl", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_landslide", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_tremor_stomp", 1.6, { damage: 1.2, launch: 6, reach: 1.6 }),
  ],
}

export const SCRAP_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Rapiécé de tôles et de lames rouillées.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_scrap_throw: ["Lancer de ferraille", "Un projectile, à quelques pas."],
      attack_scrap_ram: ["Bélier de tôle", "Il se jette sur vous."],
      attack_blade_spin: ["Toupie de lames", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_scrap_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_scrap_ram", 2, { push: 2.4, reach: 1.8 }),
    blow("attack_blade_spin", 1.8, { push: 2, reach: 1 }),
  ],
}

export const INDUSTRIAL_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Une chaudière greffée crache encore sa vapeur.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_steam_blast: ["Jet de vapeur", "Un jet continu à courte distance."],
      attack_piston_slam: ["Coup de piston", "Frappe le sol : l’onde vous soulève."],
      attack_furnace_charge: ["Charge de la fournaise", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_steam_blast", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_piston_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_furnace_charge", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const CHAINED_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Ses chaînes n’ont pas suffi à le retenir.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_chain_whip: ["Fouet de chaîne", "Frappe plus loin qu’on ne le croit."],
      attack_chain_cyclone: ["Cyclone de chaînes", "Il tourne sur lui-même et balaie autour."],
      attack_binding_chains: ["Chaînes entravantes", "Une invocation qui vous atteint à distance."],
    },
  },
  attacks: [
    blow("attack_chain_whip", 1.9, { reach: 2.2 }),
    blow("attack_chain_cyclone", 1.8, { push: 2, reach: 1 }),
    blow("attack_binding_chains", 3, { reach: 3 }),
  ],
}

export const MANY_EYED_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Trop d’yeux, et aucun ne vous lâche.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_eye_flash: ["Éclat des yeux", "Une explosion tout autour de lui."],
      attack_eye_beam: ["Rayon oculaire", "Un projectile, à quelques pas."],
      attack_many_claws: ["Griffes multiples", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_eye_flash", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_eye_beam", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_many_claws", 1.8, { damage: 1.1 }),
  ],
}

export const CARNIVOROUS_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Une plante carnivore a pris la place de sa gueule.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_plant_chomp: ["Mâchoire végétale", "Une morsure."],
      attack_tendril_grab: ["Saisie des vrilles", "Frappe plus loin qu’on ne le croit."],
      attack_digestive_spray: ["Suc digestif", "Un jet continu à courte distance."],
    },
  },
  attacks: [
    blow("attack_plant_chomp", 1.4, { damage: 1.3, push: 0 }),
    blow("attack_tendril_grab", 1.9, { reach: 2.2 }),
    blow("attack_digestive_spray", 2.3, { damage: 1.2, reach: 2 }),
  ],
}

export const HEMATIC_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Il manie son propre sang comme une arme.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_blood_spray: ["Gerbe de sang", "Un jet continu à courte distance."],
      attack_blood_orb: ["Orbe de sang", "Un projectile, à quelques pas."],
      attack_blood_lash: ["Fouet de sang", "Frappe plus loin qu’on ne le croit."],
    },
  },
  attacks: [
    blow("attack_blood_spray", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_blood_orb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_blood_lash", 1.9, { reach: 2.2 }),
  ],
}

export const FRAGMENTED_ZOMBIE: ZombieSpec = {
  hp: 1100,
  speed: 2.7,
  dmg: 18,
  radius: 0.46,
  score: 340,
  lore: {
    description: "Ses morceaux flottent et se recollent.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_fragment_shot: ["Tir de fragment", "Un projectile, à quelques pas."],
      attack_debris_spin: ["Ronde de débris", "Il tourne sur lui-même et balaie autour."],
      attack_reassemble: ["Recomposition", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_fragment_shot", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_debris_spin", 1.8, { push: 2, reach: 1 }),
    blow("attack_reassemble", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const ANCIENT_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Un mort d’un autre âge, chargé de reliques.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_ancient_curse: ["Malédiction", "Une invocation qui vous atteint à distance."],
      attack_temple_slam: ["Colère du temple", "Frappe le sol : l’onde vous soulève."],
      attack_relic_throw: ["Lancer de relique", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_ancient_curse", 3, { reach: 3 }),
    blow("attack_temple_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_relic_throw", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const NEBULOUS_ZOMBIE: ZombieSpec = {
  hp: 1380,
  speed: 2.43,
  dmg: 18,
  radius: 0.55,
  score: 340,
  heavy: true,
  lore: {
    description: "Un corps de brume aux contours incertains.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_nebula_breath: ["Souffle nébuleux", "Un jet continu à courte distance."],
      attack_void_orb: ["Orbe du vide", "Un projectile, à quelques pas."],
      attack_mist_step: ["Pas de brume", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_nebula_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_void_orb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_mist_step", 1.6, { push: 2.4, reach: 1.8 }),
  ],
}
