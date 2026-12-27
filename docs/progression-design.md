# Player progression: levels, unlocks and ROY

Status: proposal, not implemented. Numbers come from reading the code; no run
was played or measured.

## 1. Today

| Subject                                       | State                                                                                     | Where                                        |
| --------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------- |
| Player level, XP                              | None. The server keeps kills, runs, victories, best wave, skins, ROY                      | `server/game-store.ts`                       |
| Starting weapons                              | PULSE-R (rifle) and PIOCHE-9 (pistol), whatever the difficulty                            | `src/game/run/kit.ts`                        |
| Weapons                                       | All 33 available to everyone, limited by the wave in chests (tiers at waves 1, 4, 10, 25) | `src/game/systems/progression/loot-rolls.ts` |
| Mods, tunes, forge, reroll, medkits, grenades | Open to everyone from the first run                                                       | `src/game/data/mods.ts`, `stations.ts`       |
| Difficulties                                  | Easy, Normal, Hard and Nightmare open to everyone; online, set by the squad size          | `src/game/data/difficulties.ts`              |
| Modes                                         | One chapter of 500 waves; chapters 2 and 3 are empty slots                                | `src/ui/screens/chapters-screen.tsx`         |

### ROY today

- Per wave: 100 to 109 for the first ten, then a gentle rise to 350 at wave 500 (`waveReward` in `src/game/data/pricing.ts`). The loot of a kill is 1, 5 or 10 for the first ten waves, then its rich draws shrink with the wave (`lootShare` in `server/roy.ts`), so a wave pays about 250 ROY at the start and 350 to 400 late in the run.
- Per kill: 1, 5 or 10 ROY (70 % / 25 % / 5 %), 2.45 on average.
- Gilded body: 500 ROY every 10 waves.
- Caps: 12 000 ROY per player per day (`DAILY_REWARD`), and 2 % of the bank per
  day for everyone (`server/roy.ts`).
- One payout a minute at most; a replayed wave pays no loot again.

Solo, normal difficulty:

| Wave | Zombies | Reward | Loot               | Wave total | Cumulative |
| ---- | ------- | ------ | ------------------ | ---------- | ---------- |
| 1    | 60      | 100    | 147                | 247        | 247        |
| 10   | 96      | 109    | 235 + 500 (gilded) | 844        | 3 456      |
| 14   | 102     | 113    | 250                | 363        | 4 867      |
| 15   | 103     | 114    | 252                | 366        | refused    |
| 50   | 136     | 149    | 333                | 482        | —          |
| 100  | 186     | 199    | 456                | 655        | —          |

A wave lasts 4 to 5 minutes (190 s of spawn, 60 s break, mod choice).

Two faults:

- The cap is reached around wave 15, about 70 minutes, in a run that lasts
  over 30 hours.
- The cap is all or nothing: the wave that would pass it is paid 0, so a
  player stops near 4 870 and earns nothing more that day.

Spendings: weapon 100 to 2 720, ammo 40, grenades 30, medkit 80 (up to ×2
later), tunes 50 to 75 % of the weapon price, skins 250 to 5 000.

## 2. XP and levels

XP sources, multiplied by the difficulty (the score multipliers already in
`difficulties.ts`: 0.7 / 1 / 1.5 / 2.2):

- 10 XP per cleared wave, times the wave number;
- 1 XP per zombie killed;
- 500 XP the first time the king falls;
- from level 25, three contracts a day, 300 to 600 XP each.

Against excess: full XP up to 5 000 XP in the day, a quarter beyond.

Curve: level n costs 500 + 200 × (n − 1) XP, no maximum. The level of the
player should be called "grade" in the game: "level" already names the tunes
of a weapon.

| Session             | Wave reached | XP    |
| ------------------- | ------------ | ----- |
| 1 h, average player | 15           | 2 475 |
| 1 h 20              | 20           | 3 895 |
| 2 h, good player    | 30           | 7 415 |

| Level | Cumulative XP | Sessions, about                    |
| ----- | ------------- | ---------------------------------- |
| 5     | 4 500         | 2                                  |
| 10    | 14 000        | 5 to 8                             |
| 15    | 28 500        | 9 to 12                            |
| 20    | 48 000        | 14 to 18                           |
| 30    | 102 000       | 25                                 |
| 50    | 270 000       | 50, seven weeks at a session a day |

With the quarter past 5 000 XP a day, an intensive player cannot reach level
50 in under a month.

## 3. Unlocks

| Level | Cumulative XP | Unlocks                                                   |
| ----- | ------------- | --------------------------------------------------------- |
| 0     | 0             | PIOCHE-9 + GUÊPE, Easy, Normal, 6 base mods               |
| 1     | 500           | ÉCLATEUR, PUCE                                            |
| 2     | 1 200         | PIC-VERT, medkits at the station                          |
| 3     | 2 100         | PULSE-R (today's starting rifle), grenades at the station |
| 4     | 3 200         | MACHETTE, armory reroll                                   |
| 5     | 4 500         | BELETTE, choice of the starting main weapon               |
| 6     | 6 000         | CHUCHOTEUSE, Damage tune                                  |
| 7     | 7 700         | CASTOR, Accuracy tune                                     |
| 8     | 9 600         | FRELON, Rapid fire and Lucky mods                         |
| 9     | 11 700        | COUTEAU, Magazine tune                                    |
| 10    | 14 000        | Hard, VECTOR, Rate tune                                   |
| 11    | 16 500        | GROS SIX, Vampire and Hawk eye mods                       |
| 12    | 19 200        | HACHE, Reload tune                                        |
| 13    | 22 100        | TRIPLETTE                                                 |
| 14    | 25 200        | MASTODONTE, Forge                                         |
| 15    | 28 500        | CIGALE, Quick assault mode                                |
| 16    | 32 000        | LONGUE-VUE                                                |
| 17    | 35 700        | PIGNE-44                                                  |
| 18    | 39 600        | CHENILLE, choice of the starting sidearm                  |
| 19    | 43 700        | M249                                                      |
| 20    | 48 000        | Nightmare, RAILGUN                                        |
| 21    | 52 500        | BUFFLE                                                    |
| 22    | 57 200        | MILAN, Explosive bullets mod                              |
| 23    | 62 100        | MOISSONNEUSE, Reactive armour mod                         |
| 24    | 67 200        | TAMBOUR                                                   |
| 25    | 72 500        | Daily contracts                                           |
| 26    | 78 000        | PÉTOIRE                                                   |
| 27    | 83 700        | KATANA                                                    |
| 28    | 89 600        | DÉTONATEUR                                                |
| 29    | 95 700        | ARC-MAÎTRE                                                |
| 30    | 102 000       | CONDOR, Siege mode                                        |
| 35    | 136 500       | ENCLUME, last weapon; title                               |
| 40    | 176 000       | Fourth mod offered between two waves                      |
| 45    | 220 500       | Title, one more contract a day                            |
| 50    | 270 000       | Prestige 1                                                |

Rules:

- A locked weapon comes out of no chest and of no armory.
- The six base mods are Fast reload, XL magazines, Shield core,
  Propulsor, Scavenger and Siphon; the other six come at levels 8, 11, 22 and 23.
- Some of the 33 weapons may be out of play (`isInPlay` in
  `src/game/data/kingdom-arms.ts`); that was not checked.
- Levels 31 to 49 hold no more weapons: titles and insignia must fill them.
- Quick assault (30 waves), Siege and the contracts do not exist: they are to
  be built.

## 4. ROY per level

The cap of 5 000 becomes a cap per level. Each payout is multiplied by a
share, sized so that the cap is reached around wave 15 at every level.

| Level                           | Daily cap                           | Share per wave | ROY at wave 10 |
| ------------------------------- | ----------------------------------- | -------------- | -------------- |
| 0 to 2                          | 100                                 | 2 %            | 7              |
| 3 to 5                          | 200                                 | 4 %            | 14             |
| 6 to 8                          | 300                                 | 6 %            | 21             |
| 9 to 11                         | 400                                 | 8 %            | 28             |
| 12 to 15                        | 500                                 | 10 %           | 34             |
| 16 to 50                        | 600, then +100 a level, up to 4 000 | 12 % to 80 %   | 41 to 275      |
| Prestige 1 (level 50)           | 5 000                               | 100 %          | 344, as today  |
| Prestige 2 (level 100)          | 6 000                               | 120 %          | 413            |
| Prestige 3 and more (level 150) | 7 000, maximum                      | 140 %          | 482            |

- Prestige is a rank reached every 50 levels, with no reset: a reset would
  lower the ROY cap, which is a punishment.
- Unchanged: one payout a minute, no loot paid twice for a replayed wave, and
  the 2 % bank share a day, which stays the real safeguard.
- Effect: the maximum goes from 5 000 to 7 000, and a beginner no longer
  takes 5 000 on the first day.

## 5. Modes and difficulties

- Easy and Normal from level 0, Hard at level 10, Nightmare at level 20.
- Online, the difficulty stays set by the number of players. A player under
  the needed level can play with friends, but earns XP and ROY as in Normal.

## 6. Points of vigilance

1. A beginner can buy: supplies cost 30 to 80 ROY, within the first wave's pay.
2. Current players would fall from 5 000 to 100 a day. Proposal: turn their
   history into starting XP, 100 per best wave, 200 per run, 1 per 10 kills. A
   veteran at wave 30 with 40 runs and 6 000 kills starts at level 9.
3. What is free today becomes locked (Forge, tunes, mods, Nightmare); the
   conversion limits the loss, but it must be announced.
4. The numbers are to be set on real data: the server knows each player's
   best wave (table `progress`).
5. Level, cap and share are decided by the server, like the prices today;
   otherwise a client writes its own level.

## 7. What it touches

- Server: `server/game-store.ts` (XP and unlocks), `server/roy.ts` (cap and
  share per level), `server/telemetry-api.ts` (XP at the end of a run).
- Data: a shared table of levels, on the model of `src/game/data/pricing.ts`.
- Game: `src/game/run/kit.ts`, `loot-rolls.ts`, `progression-system.ts` and
  `src/game/run/station-shop.ts`, filtered by the unlocks.
- Interface: locks on `deployment-screen.tsx`, a progression screen, XP on
  `end-screen.tsx`.
- Tests that pin 5 000 and `waveReward` are to be rewritten.

## 8. Decisions to take

1. First cap at 100, or at 200 or 300 to keep the stations open?
2. Prestige without a reset, or as in Call of Duty?
3. Conversion of current players into starting XP, and with which rates?
