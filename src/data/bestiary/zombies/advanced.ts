import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const ARMORED_ZOMBIE: ZombieSpec = {
  hp: 800,
  speed: 2.4,
  dmg: 18,
  radius: 0.55,
  score: 220,
  heavy: true,
  lore: {
    description: "Un ancien garde du royaume, resté dans son armure. Il encaisse et il frappe lourd.",
    behaviour: "Avance au pas lourd et cherche le contact.",
    abilities: ["Ses plaques tiennent tant qu’il lui reste la moitié de sa vie."],
    resistances: ["35 % de dégâts en moins au-dessus de la moitié de sa vie."],
    spawn: "Sort de terre.",
    blows: {
      hook_right: ["Crochet droit", "Un poing ganté de fer."],
      hook_left: ["Crochet gauche", "Un poing ganté de fer."],
      attack_helmet_bash: ["Coup de casque", "Il charge tête la première."],
      kick: ["Coup de pied", "Vous envoie plusieurs mètres en arrière."],
      hammer_smash: ["Marteau", "Les deux poings au sol : vous décollez."],
    },
  },
  attacks: [
    blow("hook_right", 0.95, { push: 1.2 }),
    blow("hook_left", 0.95, { push: 1.2 }),
    blow("attack_helmet_bash", 0.8, { damage: 1.1 }),
    blow("kick", 0.95, { push: 3.2 }),
    blow("hammer_smash", 1.35, { damage: 1.6, launch: 6, reach: 0.6 }),
  ],
}

export const TOXIC_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Ses veines vertes débordent de poison.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_toxic_vomit: ["Vomi toxique", "Un jet continu à courte distance."],
      attack_poison_bomb: ["Bombe de poison", "Un projectile, à quelques pas."],
      attack_gas_burst: ["Explosion de gaz", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_toxic_vomit", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_poison_bomb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_gas_burst", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const CORRUPTED_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Le mal du royaume l’a entièrement dévoré.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_void_shard: ["Éclat du néant", "Un projectile, à quelques pas."],
      attack_corrupt_surge: ["Flux corrompu", "Une invocation qui vous atteint à distance."],
      attack_void_claws: ["Griffes du néant", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_void_shard", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_corrupt_surge", 3, { reach: 3 }),
    blow("attack_void_claws", 1.8, { damage: 1.1 }),
  ],
}

export const GEL_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Une gelée qui a gardé forme humaine.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_slime_ball: ["Boule visqueuse", "Un projectile, à quelques pas."],
      attack_slime_splash: ["Éclaboussure visqueuse", "Frappe le sol : l’onde vous soulève."],
      attack_engulf: ["Engloutissement", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_slime_ball", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_slime_splash", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_engulf", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const ELECTRIC_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "La foudre reste prisonnière de son corps.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_ball_lightning: ["Foudre en boule", "Un projectile, à quelques pas."],
      attack_discharge: ["Décharge", "Une explosion tout autour de lui."],
      attack_shock_dash: ["Charge électrique", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_ball_lightning", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_discharge", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_shock_dash", 1.6, { push: 2.4, reach: 1.8 }),
  ],
}

export const RADIOACTIVE_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Il luit dans le noir, et ce n’est pas bon signe.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_isotope: ["Isotope", "Un projectile, à quelques pas."],
      attack_meltdown: ["Fusion", "Une explosion tout autour de lui."],
      attack_gamma_breath: ["Souffle gamma", "Un jet continu à courte distance."],
    },
  },
  attacks: [
    blow("attack_isotope", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_meltdown", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_gamma_breath", 2.3, { damage: 1.2, reach: 2 }),
  ],
}

export const CRYSTAL_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Des cristaux ont percé sa chair de part en part.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_crystal_shard: ["Éclat de cristal", "Un projectile, à quelques pas."],
      attack_crystal_spikes: ["Pics de cristal", "Frappe le sol : l’onde vous soulève."],
      attack_crystal_ram: ["Bélier de cristal", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_crystal_shard", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_crystal_spikes", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_crystal_ram", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const GEODE_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Une carapace de pierre ouverte sur un cœur scintillant.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_geode_shard: ["Éclat de géode", "Un projectile, à quelques pas."],
      attack_geode_eruption: ["Éruption minérale", "Frappe le sol : l’onde vous soulève."],
      attack_geode_nova: ["Nova de géode", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_geode_shard", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_geode_eruption", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_geode_nova", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const MYCELIUM_ZOMBIE: ZombieSpec = {
  hp: 810,
  speed: 2.61,
  dmg: 14,
  radius: 0.55,
  score: 230,
  heavy: true,
  lore: {
    description: "Le champignon le commande désormais tout entier.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_mycelium_cloud: ["Nuée mycélienne", "Une explosion tout autour de lui."],
      attack_fungal_trap: ["Piège fongique", "Une invocation qui vous atteint à distance."],
      attack_cap_toss: ["Lancer de chapeau", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_mycelium_cloud", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_fungal_trap", 3, { reach: 3 }),
    blow("attack_cap_toss", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const VOLCANIC_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "La lave bat sous sa croûte noire.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_eruption: ["Éruption", "Une explosion tout autour de lui."],
      attack_lava_bomb: ["Bombe de lave", "Un projectile, à quelques pas."],
      attack_magma_fist: ["Poing de magma", "Frappe le sol : l’onde vous soulève."],
    },
  },
  attacks: [
    blow("attack_eruption", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_lava_bomb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_magma_fist", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
  ],
}

export const TAR_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Une poix noire le recouvre et englue tout.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_tar_glob: ["Boule de goudron", "Un projectile, à quelques pas."],
      attack_tar_splash: ["Éclaboussure", "Frappe le sol : l’onde vous soulève."],
      attack_tar_engulf: ["Étreinte de poix", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_tar_glob", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_tar_splash", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_tar_engulf", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const RESIN_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Figé à demi dans l’ambre, il force pour avancer.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_resin_glob: ["Jet de résine", "Un projectile, à quelques pas."],
      attack_amber_slam: ["Choc d’ambre", "Frappe le sol : l’onde vous soulève."],
      attack_amber_headbutt: ["Coup de tête d’ambre", "Un coup de tête sec."],
    },
  },
  attacks: [
    blow("attack_resin_glob", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_amber_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_amber_headbutt", 1.4, { push: 2 }),
  ],
}

export const MAGNETIC_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Le métal des rues vient se coller à lui.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_magnet_hurl: ["Projection de ferraille", "Un projectile, à quelques pas."],
      attack_magnetic_pull: ["Attraction", "Une invocation qui vous atteint à distance."],
      attack_polarity_blast: ["Onde de polarité", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_magnet_hurl", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_magnetic_pull", 3, { reach: 3 }),
    blow("attack_polarity_blast", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const BIOCHEMICAL_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Un cobaye échappé, plein de réactifs instables.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_chemical_spray: ["Jet chimique", "Un jet continu à courte distance."],
      attack_vial_bomb: ["Fiole explosive", "Un projectile, à quelques pas."],
      attack_reagent_blast: ["Réaction en chaîne", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_chemical_spray", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_vial_bomb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_reagent_blast", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const HYBRID_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Mi-homme, mi-bête : la mutation n’a pas choisi.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_beast_uppercut: ["Uppercut bestial", "Vous envoie en l’air."],
      attack_hybrid_claws: ["Griffes hybrides", "Une série de coups rapides."],
      attack_hybrid_charge: ["Charge bestiale", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_beast_uppercut", 1.4, { damage: 1.3, launch: 9 }),
    blow("attack_hybrid_claws", 1.8, { damage: 1.1 }),
    blow("attack_hybrid_charge", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const REGENERATING_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Sa chair se referme sous vos yeux.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_tendril_lash: ["Fouet de filaments", "Frappe plus loin qu’on ne le croit."],
      attack_frenzied_claws: ["Griffes frénétiques", "Une série de coups rapides."],
      attack_leech_grab: ["Saisie sangsue", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_tendril_lash", 1.9, { reach: 2.2 }),
    blow("attack_frenzied_claws", 1.8, { damage: 1.1 }),
    blow("attack_leech_grab", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const HIVE_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Son torse est une ruche.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_hive_release: ["Libération de la ruche", "Une invocation qui vous atteint à distance."],
      attack_honeycomb_throw: ["Lancer de rayon", "Un projectile, à quelques pas."],
      attack_hive_claws: ["Griffes piquantes", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_hive_release", 3, { reach: 3 }),
    blow("attack_honeycomb_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_hive_claws", 1.8, { damage: 1.1 }),
  ],
}

export const SWARM_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Un essaim entier niche dans sa poitrine.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_swarm_send: ["Envoi de l’essaim", "Une invocation qui vous atteint à distance."],
      attack_insect_breath: ["Souffle d’insectes", "Un jet continu à courte distance."],
      attack_infested_claws: ["Griffes infestées", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_swarm_send", 3, { reach: 3 }),
    blow("attack_insect_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_infested_claws", 1.8, { damage: 1.1 }),
  ],
}

export const DEVOURER_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Son ventre est une seconde gueule.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_belly_chomp: ["Gueule du ventre", "Une morsure."],
      attack_devour_lunge: ["Ruée vorace", "Il se jette sur vous."],
      attack_shovel_claws: ["Pelletées de griffes", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_belly_chomp", 1.4, { damage: 1.3, push: 0 }),
    blow("attack_devour_lunge", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_shovel_claws", 1.8, { damage: 1.1 }),
  ],
}

export const SERPENT_ZOMBIE: ZombieSpec = {
  hp: 650,
  speed: 2.9,
  dmg: 14,
  radius: 0.46,
  score: 230,
  lore: {
    description: "Des serpents remplacent ce qu’il a perdu.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_snake_strike: ["Frappe du serpent", "Frappe plus loin qu’on ne le croit."],
      attack_venom_spit: ["Crachat de venin", "Un jet continu à courte distance."],
      attack_viper_claws: ["Griffes de vipère", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_snake_strike", 1.9, { reach: 2.2 }),
    blow("attack_venom_spit", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_viper_claws", 1.8, { damage: 1.1 }),
  ],
}
