import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const FROZEN_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Un givre bleu couvre ses plaies ; son souffle glace l’air.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_frost_breath: ["Souffle de givre", "Un jet continu à courte distance."],
      attack_ice_throw: ["Lancer de glace", "Un projectile, à quelques pas."],
      attack_ice_slam: ["Choc de glace", "Frappe le sol : l’onde vous soulève."],
    },
  },
  attacks: [
    blow("attack_frost_breath", 2.4, { damage: 1.2, reach: 2 }),
    blow("attack_ice_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_ice_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
  ],
}

export const BURNT_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Rescapé des bûchers, il fume encore.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_ember_throw: ["Jet de braises", "Un projectile, à quelques pas."],
      attack_ash_breath: ["Souffle de cendres", "Un jet continu à courte distance."],
      attack_scorch_dash: ["Charge brûlante", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_ember_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_ash_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_scorch_dash", 1.6, { push: 2.4, reach: 1.8 }),
  ],
}

export const BURNING_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Il brûle sans jamais se consumer.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_fireball_throw: ["Boule de feu", "Un projectile, à quelques pas."],
      attack_fire_breath: ["Souffle de feu", "Un jet continu à courte distance."],
      attack_immolation: ["Immolation", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_fireball_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_fire_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_immolation", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const FUNGAL_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Des champignons ont pris racine dans ses épaules.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_spore_burst: ["Nuage de spores", "Une explosion tout autour de lui."],
      attack_spore_cough: ["Toux de spores", "Un jet continu à courte distance."],
      attack_shroom_throw: ["Lancer de champignon", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_spore_burst", 2, { push: 2.4, reach: 2 }),
    blow("attack_spore_cough", 1.5, { damage: 1.2, reach: 2 }),
    blow("attack_shroom_throw", 2.6, { push: 0.6, reach: 3 }),
  ],
}

export const THORNY_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Hérissé d’épines, mieux vaut ne pas l’approcher.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_spine_volley: ["Volée d’épines", "Une explosion tout autour de lui."],
      attack_spine_spin: ["Toupie d’épines", "Il tourne sur lui-même et balaie autour."],
      attack_spine_charge: ["Charge hérissée", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_spine_volley", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_spine_spin", 1.8, { push: 2, reach: 1 }),
    blow("attack_spine_charge", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const VEGETAL_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "La forêt l’a repris : ses bras sont des lianes.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_creeper_lash: ["Fouet de liane", "Frappe plus loin qu’on ne le croit."],
      attack_overgrowth: ["Poussée sauvage", "Une invocation qui vous atteint à distance."],
      attack_seed_bomb: ["Bombe de graines", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_creeper_lash", 1.9, { reach: 2.2 }),
    blow("attack_overgrowth", 3, { reach: 3 }),
    blow("attack_seed_bomb", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const PARASITE_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Quelque chose vit en lui et cherche un autre hôte.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_parasite_lash: ["Fouet parasite", "Frappe plus loin qu’on ne le croit."],
      attack_parasite_launch: ["Lâcher de parasite", "Une invocation qui vous atteint à distance."],
      attack_host_bite: ["Morsure de l’hôte", "Une morsure."],
    },
  },
  attacks: [
    blow("attack_parasite_lash", 1.9, { reach: 2.2 }),
    blow("attack_parasite_launch", 3, { reach: 3 }),
    blow("attack_host_bite", 1.4, { damage: 1.3, push: 0 }),
  ],
}

export const ROOT_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Des racines le traversent et fouillent le sol.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_root_lash: ["Fouet de racine", "Frappe plus loin qu’on ne le croit."],
      attack_root_burst: ["Racines jaillissantes", "Une invocation qui vous atteint à distance."],
      attack_branch_claws: ["Griffes de branches", "Une série de coups rapides."],
    },
  },
  attacks: [
    blow("attack_root_lash", 1.9, { reach: 2.2 }),
    blow("attack_root_burst", 3, { reach: 3 }),
    blow("attack_branch_claws", 1.8, { damage: 1.1 }),
  ],
}

export const SLIMY_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Il suinte une glaire épaisse qui colle à tout.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_mucus_ball: ["Boule de glaire", "Un projectile, à quelques pas."],
      attack_mucus_flood: ["Vague de glaire", "Frappe le sol : l’onde vous soulève."],
      attack_mucus_engulf: ["Étreinte gluante", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_mucus_ball", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_mucus_flood", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_mucus_engulf", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const WINGED_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Des ailes déchirées lui ont poussé dans le dos.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_dive: ["Piqué", "Il se jette sur vous."],
      attack_screech_gust: ["Rafale stridente", "Un jet continu à courte distance."],
      attack_wing_slash: ["Coup d’ailes", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_dive", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_screech_gust", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_wing_slash", 1.8, { push: 2, reach: 1 }),
  ],
}

export const CRACKED_ICE_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Un bloc de glace fendu qui tient encore debout.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_ice_fragment: ["Éclat de glace", "Un projectile, à quelques pas."],
      attack_frost_shatter: ["Bris de givre", "Frappe le sol : l’onde vous soulève."],
      attack_shard_nova: ["Nova d’éclats", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_ice_fragment", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_frost_shatter", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_shard_nova", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const AQUATIC_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Remonté des douves, couvert d’algues.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_water_jet: ["Jet d’eau", "Un jet continu à courte distance."],
      attack_weed_lash: ["Fouet d’algues", "Frappe plus loin qu’on ne le croit."],
      attack_water_orb: ["Orbe d’eau", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_water_jet", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_weed_lash", 1.9, { reach: 2.2 }),
    blow("attack_water_orb", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const BLOOMING_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Des fleurs éclosent sur sa peau morte.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_pollen_burst: ["Explosion de pollen", "Une explosion tout autour de lui."],
      attack_petal_bomb: ["Bombe de pétales", "Un projectile, à quelques pas."],
      attack_stem_lash: ["Fouet de tige", "Frappe plus loin qu’on ne le croit."],
    },
  },
  attacks: [
    blow("attack_pollen_burst", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_petal_bomb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_stem_lash", 1.9, { reach: 2.2 }),
  ],
}

export const SANDY_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Le sable coule de ses blessures.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_sand_ball: ["Boule de sable", "Un projectile, à quelques pas."],
      attack_sand_wave: ["Vague de sable", "Frappe le sol : l’onde vous soulève."],
      attack_sandstorm: ["Tempête de sable", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_sand_ball", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_sand_wave", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_sandstorm", 1.8, { push: 2, reach: 1 }),
  ],
}

export const ASHEN_ZOMBIE: ZombieSpec = {
  hp: 500,
  speed: 2.7,
  dmg: 12,
  radius: 0.55,
  score: 160,
  heavy: true,
  lore: {
    description: "Gris de cendre, lourd comme un mur calciné.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_cinder_slam: ["Choc de scories", "Frappe le sol : l’onde vous soulève."],
      attack_clinker_throw: ["Lancer de mâchefer", "Un projectile, à quelques pas."],
      attack_ash_stomp: ["Piétinement de cendres", "Frappe le sol : l’onde vous soulève."],
    },
  },
  attacks: [
    blow("attack_cinder_slam", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_clinker_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_ash_stomp", 1.6, { damage: 1.2, launch: 6, reach: 1.6 }),
  ],
}

export const DUNE_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Drapé de bandes usées par le désert.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_dune_blind: ["Poignée aveuglante", "Un projectile, à quelques pas."],
      attack_dune_devil: ["Tourbillon des dunes", "Il tourne sur lui-même et balaie autour."],
      attack_wrap_lash: ["Fouet de bandelettes", "Frappe plus loin qu’on ne le croit."],
    },
  },
  attacks: [
    blow("attack_dune_blind", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_dune_devil", 1.8, { push: 2, reach: 1 }),
    blow("attack_wrap_lash", 1.9, { reach: 2.2 }),
  ],
}

export const SWAMP_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Couvert de vase, il sent le marais.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_mud_ball: ["Boule de vase", "Un projectile, à quelques pas."],
      attack_swamp_gas: ["Gaz des marais", "Un jet continu à courte distance."],
      attack_bog_drag: ["Traction fangeuse", "Il vous agrippe."],
    },
  },
  attacks: [
    blow("attack_mud_ball", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_swamp_gas", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_bog_drag", 1.6, { damage: 1.4, push: 0, reach: 0.8 }),
  ],
}

export const CRACKED_ZOMBIE: ZombieSpec = {
  hp: 400,
  speed: 3,
  dmg: 12,
  radius: 0.46,
  score: 160,
  lore: {
    description: "Sa peau de roche se fend à chaque coup.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_quake: ["Séisme", "Frappe le sol : l’onde vous soulève."],
      attack_rock_throw: ["Jet de roc", "Un projectile, à quelques pas."],
      attack_stone_headbutt: ["Coup de crâne de pierre", "Un coup de tête sec."],
    },
  },
  attacks: [
    blow("attack_quake", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_rock_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_stone_headbutt", 1.4, { push: 2 }),
  ],
}
