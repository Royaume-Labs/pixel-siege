# Weapons — Blockbench `check_model` audit (22/12/2026)

First full `check_model` pass over the 55 weapon source models of `agent/feat/weapons`
(the 56th catalogue weapon, `toilet-paper-launcher`, is the owner's WIP branch and was
not audited). Each `public/assets/models/weapons/sources/<slug>.bbmodel` was loaded in the
live Blockbench 5.2.4 instance through the MCP `execute_script` tool
(`Codecs.project.load(JSON.parse(bbmodel), {path: '<slug>.bbmodel', no_file: true})`) and
audited with the MCP `check_model` tool. The rigged companion files and the exported
`.glb` files were not audited, and `analyze_animation` was not run.

Result: 55 / 55 models open and parse cleanly in Blockbench (cubes, groups, 128×128
texture and the 12 weapon state clips all load), but **none of them is clean under
`check_model`**: 2786 findings in total.

| Finding                            |   Count | What it is                                                                                                                 |
| ---------------------------------- | ------: | -------------------------------------------------------------------------------------------------------------------------- |
| `coplanar_overlap`                 |    1804 | two faces share a plane and overlap — z-fighting risk in game; `fix_z_fighting` or inflate/move the smaller cube by ≥ 0.05 |
| `side_name_on_centred_part`        |     550 | a `_left` / `_right` name on a part that is actually centred — naming noise, no visual effect                              |
| `hidden_cube`                      |     352 | cube completely inside another cube — wasted geometry                                                                      |
| `floating_part`                    |      44 | part that touches nothing (detached detail)                                                                                |
| `wrong_side` / `pair_on_same_side` | 15 / 15 | a left/right named part on the wrong side, or a pair on the same side (mostly `double-pistol` akimbo pairs)                |
| `unpaired_side`                    |       5 | `_left`/`_right` part with no counterpart                                                                                  |
| `duplicate_cube`                   |       1 | exact duplicate cube (`burst-rifle`)                                                                                       |

Per weapon:

| Weapon                        | Cubes | Groups | Issues | Coplanar | Hidden | Floating | Side name | Other                               |
| ----------------------------- | ----: | -----: | -----: | -------: | -----: | -------: | --------: | ----------------------------------- |
| `anti-materiel-rifle`         |   152 |     17 |     62 |       39 |      2 |        1 |        20 | —                                   |
| `assault-rifle`               |    89 |     17 |     22 |       16 |      1 |        0 |         5 | —                                   |
| `automatic-shotgun`           |   169 |     19 |    106 |       74 |      4 |        0 |        28 | —                                   |
| `banana-launcher`             |   101 |     15 |     40 |       22 |     10 |        0 |         8 | —                                   |
| `baseball-bat`                |    84 |      6 |     35 |       33 |      0 |        0 |         2 | —                                   |
| `battle-rifle`                |   113 |     17 |     28 |       16 |      2 |        0 |        10 | —                                   |
| `belt-fed-machine-gun`        |   159 |     19 |     75 |       53 |      5 |        1 |        16 | —                                   |
| `bolt-action-rifle`           |    98 |     17 |     47 |       34 |      2 |        0 |        11 | —                                   |
| `bubble-gun`                  |   129 |     15 |     41 |       27 |      5 |        3 |         6 | —                                   |
| `burst-rifle`                 |   111 |     17 |     22 |       13 |      2 |        0 |         6 | duplicate_cube 1                    |
| `compact-machine-gun`         |   123 |     17 |     51 |       33 |      4 |        2 |        12 | —                                   |
| `compact-pistol`              |    73 |     14 |     70 |       38 |      6 |        0 |        26 | —                                   |
| `confetti-cannon`             |   112 |     15 |     45 |       19 |     15 |        5 |         6 | —                                   |
| `disco-ray`                   |   140 |     15 |     42 |       25 |      6 |        5 |         6 | —                                   |
| `double-barrel-shotgun`       |   106 |     18 |     57 |       33 |      6 |        0 |        18 | —                                   |
| `double-pistol`               |   145 |     15 |     98 |       39 |      9 |        1 |        25 | pair_on_same_side 12, wrong_side 12 |
| `drain-unclogger-cannon`      |   119 |     15 |     54 |       30 |     16 |        0 |         8 | —                                   |
| `duck-launcher`               |   126 |     15 |     60 |       29 |     20 |        3 |         8 | —                                   |
| `energy-weapon`               |   119 |     13 |     44 |       29 |      9 |        2 |         4 | —                                   |
| `explosive-grenade-launcher`  |    91 |     15 |     46 |       22 |     16 |        0 |         8 | —                                   |
| `fart-cannon`                 |   117 |     15 |     48 |       24 |     15 |        3 |         6 | —                                   |
| `flamethrower`                |   100 |     13 |     38 |       22 |     11 |        1 |         4 | —                                   |
| `flashbang`                   |    64 |      6 |     42 |       40 |      0 |        0 |         0 | pair_on_same_side 1, wrong_side 1   |
| `fly-swatter`                 |    54 |      6 |     24 |       20 |      0 |        0 |         2 | unpaired_side 2                     |
| `heavy-assault-rifle`         |   104 |     18 |     23 |        9 |      2 |        0 |        12 | —                                   |
| `heavy-machine-gun`           |   158 |     19 |     62 |       47 |      7 |        0 |         8 | —                                   |
| `heavy-sniper-rifle`          |   160 |     17 |     67 |       50 |      7 |        0 |        10 | —                                   |
| `high-capacity-machine-gun`   |   129 |     17 |     45 |       24 |      6 |        1 |        14 | —                                   |
| `high-rate-machine-gun`       |   147 |     18 |     69 |       45 |      8 |        0 |        16 | —                                   |
| `ketchup-launcher`            |   108 |     15 |     42 |       19 |     15 |        2 |         6 | —                                   |
| `knife`                       |    51 |      6 |     19 |       13 |      0 |        2 |         4 | —                                   |
| `magic-wand`                  |    87 |      8 |     23 |        9 |      0 |        4 |        10 | —                                   |
| `magnum-revolver`             |    96 |     15 |     77 |       50 |      1 |        0 |        25 | unpaired_side 1                     |
| `minigun`                     |   164 |     16 |     77 |       68 |      3 |        0 |         6 | —                                   |
| `molotov-cocktail`            |    52 |      5 |     48 |       48 |      0 |        0 |         0 | —                                   |
| `pistol`                      |    74 |     14 |     65 |       42 |      7 |        0 |        16 | —                                   |
| `plunger-launcher`            |    98 |     15 |     47 |       23 |     16 |        0 |         8 | —                                   |
| `propulsion-cannon`           |   116 |     15 |     38 |       24 |      7 |        1 |         6 | —                                   |
| `remote-explosive`            |    84 |      6 |     50 |       45 |      3 |        0 |         2 | —                                   |
| `rocket-launcher`             |    83 |     13 |     36 |       19 |     13 |        0 |         4 | —                                   |
| `rotary-grenade-launcher`     |   108 |     15 |     57 |       40 |     11 |        0 |         6 | —                                   |
| `sauce-launcher`              |   113 |     15 |     55 |       35 |     12 |        0 |         8 | —                                   |
| `semi-automatic-pistol`       |    82 |     14 |     61 |       32 |      4 |        0 |        25 | —                                   |
| `semi-automatic-shotgun`      |   136 |     18 |     68 |       45 |      7 |        0 |        16 | —                                   |
| `semi-automatic-sniper-rifle` |   132 |     16 |     74 |       49 |      8 |        0 |        15 | unpaired_side 2                     |
| `shotgun`                     |   107 |     18 |     52 |       32 |      4 |        0 |        16 | —                                   |
| `shrink-ray-cannon`           |    97 |     15 |     40 |       26 |      7 |        1 |         6 | —                                   |
| `shuriken`                    |    77 |      6 |     24 |        4 |      2 |        0 |        18 | —                                   |
| `smoke-grenade`               |    54 |      6 |     49 |       45 |      0 |        0 |         2 | pair_on_same_side 1, wrong_side 1   |
| `snowball-launcher`           |   118 |     14 |     46 |       27 |      8 |        3 |         8 | —                                   |
| `sticky-bomb`                 |    83 |      6 |     66 |       60 |      0 |        0 |         4 | pair_on_same_side 1, wrong_side 1   |
| `suppressed-machine-gun`      |   139 |     18 |     56 |       35 |      6 |        1 |        14 | —                                   |
| `tactical-carbine`            |   118 |     17 |     44 |       30 |      1 |        1 |        12 | —                                   |
| `toilet-paper-roller`         |    98 |     10 |     56 |       53 |      3 |        0 |         0 | —                                   |
| `water-balloon-launcher`      |   106 |     15 |     53 |       26 |     18 |        1 |         8 | —                                   |

Notes

- The recurring `coplanar_overlap` pairs are small detail cubes (rivets, plates, sights,
  panels) laid flush on a larger body face; they are the first thing to fix because they
  can flicker in the exported model.
- `double-pistol` carries the 12 `wrong_side` + 12 `pair_on_same_side` findings (the
  mirrored offhand pistol is named as a second right-hand pistol); `smoke-grenade`,
  `sticky-bomb`, `flashbang` have one pair each; `magnum-revolver` and
  `semi-automatic-sniper-rifle` one `unpaired_side` pair each.
- Fixing these findings changes geometry, so any fix must re-export the `.glb` and the
  rigged `.bbmodel` (`tools/weapons/export-weapon-rigged-glb.mjs`,
  `tools/weapons/export-weapon-rigged-bbmodel.mjs`), re-render the 256 preview and re-run
  the weapon tests.
- Reproduction: open a free Blockbench MCP slot, load the source with
  `Codecs.project.load`, then call `check_model`. The session used for this audit was
  closed at the end.
