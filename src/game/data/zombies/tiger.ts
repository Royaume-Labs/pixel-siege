import { blow, type ZombieSpec } from "@/game/data/zombies/zombie-spec"

export const TIGER_ZOMBIE: ZombieSpec = {
  label: "Tigre du roi",
  hp: 9000,
  speed: 4.6,
  dmg: 18,
  radius: 1.1,
  height: 2.54,
  score: 5000,
  col: 0x8a5a2a,
  eye: 0xff3c2c,
  heavy: true,
  boss: true,
  lore: {
    description: "La bête du roi, fidèle jusque dans la mort.",
    behaviour: "Charge et bondit pendant que son maître avance.",
    abilities: [],
    resistances: [],
    spawn: "Dort au pied du trône à la vague 500.",
    blows: {
      attack_bite: ["Morsure", "Ses crocs se referment."],
      attack_claw_combo: ["Double griffe", "Deux coups de patte."],
      attack_pounce: ["Bond", "Il fond sur vous."],
    },
  },
  modelHeight: 2.54,
  attacks: [
    blow("attack_bite", 1.3, 0.68, { damage: 1.3 }),
    blow("attack_claw_combo", 1.7, 0.48, {
      damage: 0.7,
      hits: [0.48, 0.95],
    }),
    blow("attack_pounce", 2.2, 1.42, {
      damage: 1.5,
      launch: 5,
      reach: 7,
      dash: [0.7, 1.4],
    }),
  ],
  clips: {
    idle: ["idle", "idle_growl"],
    move: [{ clip: "run", speed: 3.92 }],
    death: ["death"],
    headshot: "death",
    emerge: "lie_sleep",
    dormant: "lie_sleep",
    hit: "hit",
  },
}
