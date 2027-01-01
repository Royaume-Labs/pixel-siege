import { blow } from "@/data/bestiary/zombie-spec"
import type { ZombieSpec } from "@/types/bestiary"

export const ETHEREAL_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "À peine là, et pourtant bien réel.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_drift_dash: ["Glissade spectrale", "Il se jette sur vous."],
      attack_cold_wail: ["Plainte glacée", "Le choc vous repousse."],
      attack_spirit_bolt: ["Trait d’esprit", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_drift_dash", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_cold_wail", 2.4, { damage: 0.7, push: 2, reach: 3 }),
    blow("attack_spirit_bolt", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const SPECTRAL_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "L’ombre d’un sujet du royaume.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_phase_dash: ["Traversée", "Il se jette sur vous."],
      attack_wail: ["Lamentation", "Le choc vous repousse."],
      attack_soul_orb: ["Orbe d’âme", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_phase_dash", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_wail", 2.4, { damage: 0.7, push: 2, reach: 3 }),
    blow("attack_soul_orb", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const DARK_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Il se confond avec la nuit du royaume.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_shadow_step: ["Pas d’ombre", "Il se jette sur vous."],
      attack_shadow_lash: ["Fouet d’ombre", "Frappe plus loin qu’on ne le croit."],
      attack_darkness: ["Ténèbres", "Une invocation qui vous atteint à distance."],
    },
  },
  attacks: [
    blow("attack_shadow_step", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_shadow_lash", 1.9, { reach: 2.2 }),
    blow("attack_darkness", 3, { reach: 3 }),
  ],
}

export const MIRROR_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Sa peau de miroir renvoie votre propre visage.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_mirror_shard: ["Éclat de miroir", "Un projectile, à quelques pas."],
      attack_mirror_step: ["Pas reflété", "Il se jette sur vous."],
      attack_shard_storm: ["Tempête d’éclats", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_mirror_shard", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_mirror_step", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_shard_storm", 1.8, { push: 2, reach: 1 }),
  ],
}

export const ALBINO_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Blanc comme la craie, les nerfs à nu.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_nerve_lash: ["Fouet nerveux", "Frappe plus loin qu’on ne le croit."],
      attack_pale_pounce: ["Bond blême", "Il se jette sur vous."],
      attack_pale_bite: ["Morsure pâle", "Une morsure."],
    },
  },
  attacks: [
    blow("attack_nerve_lash", 1.9, { reach: 2.2 }),
    blow("attack_pale_pounce", 1.6, { push: 2.4, reach: 1.8 }),
    blow("attack_pale_bite", 1.4, { damage: 1.3, push: 0 }),
  ],
}

export const LUMINOUS_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Sa lumière aveugle avant qu’il frappe.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_light_orb: ["Orbe de lumière", "Un projectile, à quelques pas."],
      attack_blinding_flash: ["Éclair aveuglant", "Une explosion tout autour de lui."],
      attack_light_beam: ["Rayon de lumière", "Un jet continu à courte distance."],
    },
  },
  attacks: [
    blow("attack_light_orb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_blinding_flash", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_light_beam", 2.3, { damage: 1.2, reach: 2 }),
  ],
}

export const STORMY_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Un orage le suit partout.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_thunder_orb: ["Orbe de tonnerre", "Un projectile, à quelques pas."],
      attack_lightning_call: ["Appel de la foudre", "Une invocation qui vous atteint à distance."],
      attack_thunderclap: ["Coup de tonnerre", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_thunder_orb", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_lightning_call", 3, { reach: 3 }),
    blow("attack_thunderclap", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const BLIZZARD_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "L’hiver marche avec lui.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_blizzard_breath: ["Souffle de blizzard", "Un jet continu à courte distance."],
      attack_snowball: ["Boule de neige", "Un projectile, à quelques pas."],
      attack_snowstorm: ["Tourmente", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_blizzard_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_snowball", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_snowstorm", 1.8, { push: 2, reach: 1 }),
  ],
}

export const SMOKING_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Une fumée grasse s’échappe de ses fentes.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_smoke_screen: ["Rideau de fumée", "Un jet continu à courte distance."],
      attack_cinder_throw: ["Lancer de cendres", "Un projectile, à quelques pas."],
      attack_backdraft: ["Retour de flamme", "Une explosion tout autour de lui."],
    },
  },
  attacks: [
    blow("attack_smoke_screen", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_cinder_throw", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_backdraft", 2.4, { push: 2.4, reach: 2 }),
  ],
}

export const RUNIC_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Des runes anciennes brûlent sur sa peau.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_rune_bolt: ["Trait runique", "Un projectile, à quelques pas."],
      attack_rune_circle: ["Cercle de runes", "Une invocation qui vous atteint à distance."],
      attack_rune_quake: ["Séisme runique", "Frappe le sol : l’onde vous soulève."],
    },
  },
  attacks: [
    blow("attack_rune_bolt", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_rune_circle", 3, { reach: 3 }),
    blow("attack_rune_quake", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
  ],
}

export const THORNY_PLUS_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Un roncier vivant, pire que son cousin épineux.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_vine_whip: ["Fouet de ronce", "Frappe plus loin qu’on ne le croit."],
      attack_thorn_volley: ["Volée de ronces", "Une explosion tout autour de lui."],
      attack_bramble_spin: ["Roncier tournoyant", "Il tourne sur lui-même et balaie autour."],
    },
  },
  attacks: [
    blow("attack_vine_whip", 1.9, { reach: 2.2 }),
    blow("attack_thorn_volley", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_bramble_spin", 1.8, { push: 2, reach: 1 }),
  ],
}

export const VOLATILE_ZOMBIE: ZombieSpec = {
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  score: 480,
  heavy: true,
  lore: {
    description: "Un rien suffit à le faire détoner.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_volatile_blast: ["Détonation", "Une explosion tout autour de lui."],
      attack_fume_breath: ["Souffle de vapeurs", "Un jet continu à courte distance."],
      attack_fume_flask: ["Flacon fumant", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_volatile_blast", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_fume_breath", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_fume_flask", 2.1, { push: 0.6, reach: 3 }),
  ],
}

export const CHROMATIC_ZOMBIE: ZombieSpec = {
  hp: 1400,
  speed: 3.2,
  dmg: 21,
  radius: 0.46,
  score: 480,
  lore: {
    description: "Toutes les couleurs, et toutes dangereuses.",
    behaviour: "Fonce sur le joueur et varie ses trois coups.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_prism_bolt: ["Trait de prisme", "Un projectile, à quelques pas."],
      attack_rainbow_flash: ["Éclair arc-en-ciel", "Une explosion tout autour de lui."],
      attack_spectrum_beam: ["Rayon spectral", "Un jet continu à courte distance."],
    },
  },
  attacks: [
    blow("attack_prism_bolt", 2.1, { push: 0.6, reach: 3 }),
    blow("attack_rainbow_flash", 2.4, { push: 2.4, reach: 2 }),
    blow("attack_spectrum_beam", 2.3, { damage: 1.2, reach: 2 }),
  ],
}

export const ALPHA_ZOMBIE: ZombieSpec = {
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  score: 480,
  heavy: true,
  lore: {
    description: "Le plus fort de la horde. Les autres s’écartent.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps.", "Certains coups vous projettent en l’air."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_alpha_smash: ["Coup de l’alpha", "Frappe le sol : l’onde vous soulève."],
      attack_alpha_roar: ["Rugissement", "Le choc vous repousse."],
      attack_alpha_charge: ["Charge de l’alpha", "Il se jette sur vous."],
    },
  },
  attacks: [
    blow("attack_alpha_smash", 1.9, { damage: 1.2, launch: 6, reach: 1.6 }),
    blow("attack_alpha_roar", 2.4, { damage: 0.7, push: 2, reach: 3 }),
    blow("attack_alpha_charge", 2, { push: 2.4, reach: 1.8 }),
  ],
}

export const ABYSSAL_ZOMBIE: ZombieSpec = {
  hp: 1750,
  speed: 2.88,
  dmg: 21,
  radius: 0.55,
  score: 480,
  heavy: true,
  lore: {
    description: "Remonté d’un gouffre sans lumière.",
    behaviour: "Avance au pas lourd et frappe fort.",
    abilities: ["Certains coups portent au-delà du corps à corps."],
    resistances: [],
    spawn: "Sort de terre.",
    blows: {
      attack_abyss_jet: ["Jet des abysses", "Un jet continu à courte distance."],
      attack_deep_lash: ["Fouet des profondeurs", "Frappe plus loin qu’on ne le croit."],
      attack_pressure_orb: ["Orbe de pression", "Un projectile, à quelques pas."],
    },
  },
  attacks: [
    blow("attack_abyss_jet", 2.3, { damage: 1.2, reach: 2 }),
    blow("attack_deep_lash", 1.9, { reach: 2.2 }),
    blow("attack_pressure_orb", 2.1, { push: 0.6, reach: 3 }),
  ],
}
