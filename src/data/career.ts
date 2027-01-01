import type { Career } from "@/types/statistics"

/** What the player did since they came to the kingdom: the figures the game will give once it takes the page over. */
export const CAREER: Career = {
  kills: 148620,
  headshots: 31204,
  deaths: 2417,
  runs: 412,
  completed: 7,
  bestWave: 312,
  bestScore: 1284500,
  minutes: 51780,
  royEarned: 212400,
  cratesOpened: 96,
  shotsFired: 1246300,
  shotsHit: 423742,
  grenades: 8210,
  metres: 1024000,
  byFamily: { rifle: 62310, smg: 24150, shotgun: 18960, handgun: 15980, sniper: 12400, "machine-gun": 9120, launcher: 3180, melee: 1520 },
  byWeapon: {
    rifle: 48210,
    "heavy-assault-rifle": 14100,
    smg: 18340,
    shotgun: 14200,
    pistol: 9870,
    sniper: 12400,
    "suppressed-machine-gun": 5810,
    "semi-automatic-shotgun": 4760,
    "compact-pistol": 6110,
    vector: 0,
  },
}
