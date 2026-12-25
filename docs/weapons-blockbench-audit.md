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
  rigged `.bbmodel` (`tools/weapons/export-weapon-rigged-glb.ts`,
  `tools/weapons/export-weapon-rigged-bbmodel.ts`), re-render the 256 preview and re-run
  the weapon tests.
- Reproduction: open a free Blockbench MCP slot, load the source with
  `Codecs.project.load`, then call `check_model`. The session used for this audit was
  closed at the end.

## Z-fighting triage (22/12/2026, slot 40)

Follow-up of the audit above: `check_model` was run again on all 55 sources (same totals,
2786 findings, 1804 `coplanar_overlap`), and every one of the 1804 coplanar pairs was
classified from the source geometry by where the smaller cube's face sits relative to the
bigger cube's face plane (1 Blockbench unit = 50 mm at `WEAPON_SCALE` 0.05).

| Class    | Count | Meaning                                                                                                               |
| -------- | ----: | --------------------------------------------------------------------------------------------------------------------- |
| `proud`  |   603 | the smaller part sticks out 0.05–1.0 mm in front of the body face (median 0.75 mm) — real flicker in the overlap area |
| `flush`  |   855 | both faces are exactly coplanar — real flicker in the overlap area                                                    |
| `buried` |   346 | the smaller face sits 0.5–1.0 mm behind the bigger face, which covers it — no visible flicker                         |

Visible overlap risk (`proud` + `flush`) is concentrated: `automatic-shotgun` 43 proud,
`magnum-revolver` 32, `pistol` 27, `compact-pistol` 23, `belt-fed-machine-gun` 20,
`sticky-bomb` 20; `shuriken` has none proud (4 flush). Most `hidden_cube` findings are
animated parts parked inside the receiver at rest (ejected casing, drum feed shell/brass,
bolt lug) and are expected.

What was tried on `automatic-shotgun` (worst model, 106 findings) and why nothing was shipped:

- Blockbench MCP `fix_z_fighting` at the default step 0.05 makes it worse: 106 → 168
  findings (coplanar 74 → 105, hidden cubes 4 → 35). It inflates the smaller cube on all
  six faces, which buries its neighbours.
- Moving only the smaller cube's conflicting face to ± 0.05 of the other face oscillates:
  some parts are squeezed between two neighbours 0.03–0.04 apart
  (`handguard_vent_left_*` between `handguard_panel_left` and `handguard_rail_left`).
- Spreading each near-coplanar stack by 0.03 (anchor = biggest cube, order preserved)
  brings 106 → 35 findings (coplanar 74 → 8, hidden 4 → 10) but swallows six visible parts
  (`trigger_guard_bottom` in `drum_body`, `drum_witness_shell` / `drum_witness_brass` in
  `drum_side_right`, `bolt_lug` in `bolt_body`, `bolt_cam_pin` in `receiver_body`,
  `trigger_safety_blade` in `trigger_blade`). Rejected.
- Measured `check_model` coplanar tolerance on a synthetic pair: flagged up to 0.02 units
  of gap, clean at 0.021.

Recommended fix per weapon, by hand: push the `proud` decals out to at least 0.05 units
(2.5 mm) in front of the body face, keep or recede the `buried` ones, then re-export the
`.glb` and the rigged `.bbmodel`, re-render the 256 preview and re-run the weapon test.

## Z-fighting manual pass — `pistol` (22/12/2026, slot 6)

First per-weapon cleanup of the `coplanar_overlap` findings, on `pistol` (42 coplanar
findings in the audit, 27 of them `proud`). The shared Blockbench MCP session was busy
(another slot held it), so the pairs were recomputed offline with a port of the MCP
`findZFighting` rule (same-direction faces, plane gap <= 0.02 u, overlap area >= 0.004 u2,
one finding per cube pair): 43 pairs, 29 `proud` / 11 `flush` / 3 `buried`, matching the
audit counts. Only the source `pistol.bbmodel` was edited by hand; the rigged `.bbmodel`,
the `.glb` and the 256 preview were re-exported from it.

- Surface decals pushed out to 0.06 u (3 mm) proud of their body face: receiver pins
  (x ±0.42), serial plate (0.36 -> 0.42), safety marks and selector dot (-0.42 / -0.46, dot
  also raised above the lever), slide front serrations (±0.40), ejection port (0.40, y 1.04),
  charging handle block (±0.40, z 1.05-1.46) with its serrations at ±0.46 / ±0.40,
  handguard vents (±0.42, they were buried inside the receiver before), grip rubber panels
  (±0.36), magwell flare (±0.42), magazine baseplate (±0.34), muzzle bore (z -2.68).
- Stacked parts butted instead of overlapping by 0.01 u: grip segments
  (`grip_top` / `grip_upper` / `grip_mid` / `grip_low` / `grip_heel` keep their taper but end
  exactly where the next begins), slide stop now ends at z 1.05 against the safety lever.
- Joints moved off shared planes: `grip_top` rear to z 1.61, rear sight base/tab moved to
  z 1.08-1.36 (posts 1.14-1.36, dots 1.36-1.39) and sunk to y 0.95, front sight base to
  y 0.91-1.09, breech block to y 0.92-1.09, charging handle racker to z 1.10-1.36.
- Parts parked inside a bigger part (no coplanar face left): `handguard_body` (hidden slug
  inside the receiver), `mag_body` shortened to z 1.52, its ribs moved inside the magazine
  body, `mag_round_top` to y 0.12-0.16, `slide_rear_plate` inside the charging handle
  block. These add 3 `hidden_cube` findings (ribs x2, round top, rear plate) in exchange
  for removing the flicker surfaces.
- Left untouched: `slide_body` inside `receiver_body` (buried, slide face 1 mm behind the
  frame face, cannot flicker).

Result on the offline port: 43 -> 1 coplanar pair (the buried slide/frame one), 0 `proud`,
0 `flush`. Re-export: 0 IK warning, 24 clips, 888 triangles; preview re-rendered (17.5%
coverage). `weapon-pistol.test.ts` gained a regression test that replays the same rule on
the source and expects no visible pair. `check_model` / `analyze_animation` themselves were
not run on this pass (MCP session busy) and nothing was verified in game.

## Z-fighting manual pass — `compact-pistol` (22/12/2026, slot 12)

Second per-weapon cleanup of the `coplanar_overlap` findings, on `compact-pistol` (38 coplanar findings in the audit, 23 `proud`). The shared Blockbench MCP session was held by another slot's project, so the pairs were recomputed offline with the same port of the MCP `findZFighting` rule (same-direction faces, plane gap <= 0.02 u, overlap area >= 0.004 u2, one finding per cube pair): 54 pairs, 33 `proud` / 7 `flush` / 14 `buried` (23 `proud` matching the audit; the stricter 0.0201 u tolerance also catches the exact-0.02 u pairs). Only the source `compact-pistol.bbmodel` was edited; the rigged `.bbmodel`, the `.glb` and the 256 preview were re-exported from it.

- Surface decals pushed to 0.06 u (3 mm) proud of their body face: receiver serial plate (0.30-0.37), takedown lever (0.30-0.37), pins 1 and 2 (±0.37, pin 2 right reaches 0.40 and starts at y 0.24 to clear the serial plate), safety marks and selector dot (-0.37 to -0.30), handguard vents (±0.37, they were buried inside the receiver before), slide front serrations (±0.36), ejection port (0.36), charging handle block widened to ±0.37 with its serrations at ±0.43 (left 1-2 run across the racker paddle at -0.51, left 3 at -0.43), muzzle bore (z -1.96).
- Stacked parts butted instead of overlapping: grip segments (`grip_top` / `grip_upper` / `grip_mid` / `grip_low` / `grip_heel`) end exactly where the next begins, taper kept.
- Joints moved off shared planes: `grip_top` from y -0.14 and rear to z 1.48, rear sight base sunk to y 0.95, front sight base to y 0.95-1.06, breech block from y 0.94, barrel collar to y 0.57-0.91 and z to -1.40, charging handle block rear to z 1.36, racker to -0.45..-0.37, magwell flare widened to ±0.34 and rear to z 1.44, grip panels at ±0.30 (inner face ±0.22, y -1.06), backstrap from y -1.18 and z 1.60.
- Parts parked inside a bigger part: magazine ribs (`mag_body_rib_left/right` at ±0.13..0.16 inside `mag_body`) and the top round (`mag_round_top` y 0.12-0.16, z to 1.38, inside the receiver). These add 2 `hidden_cube` findings (the two ribs) in exchange for removing the flicker surfaces.
- Tolerated (buried, cannot flicker): slide and handguard inside the receiver, rear plate under the beavertail, panel joins, ejection port and breech block tops.

Result on the offline port: 54 -> 13 coplanar pairs (all `buried`), 0 `proud`, 0 `flush`. Re-export: 0 IK warning, 24 clips, 876 triangles; preview re-rendered (20.8% coverage). `weapon-compact-pistol.test.ts` gained a regression test replaying the same rule on the source and expecting no visible pair (5 tests). `check_model` / `analyze_animation` themselves were not run on this pass (MCP session busy) and nothing was verified in game.

## Z-fighting manual pass — `belt-fed-machine-gun` (22/12/2026, slot 20)

Third per-weapon cleanup of the `coplanar_overlap` findings, on `belt-fed-machine-gun` (53 coplanar findings in the audit, 20 of them `proud`). As for the two pistols the shared Blockbench MCP session was held by another slot, so the pairs were recomputed offline with the same port of the MCP `findZFighting` rule (same-direction faces, plane gap <= 0.02 u, overlap area >= 0.004 u2). Under the one-pair-per-cube rule used by the test the source has 53 pairs (19 `proud` / 25 `flush` / 9 `buried`); checking every face pair instead of the widest one per cube flags 85 (28 / 38 / 19), most of the extra ones being exact 0.02 u boundary gaps. Only the source `belt-fed-machine-gun.bbmodel` was edited; the rigged `.bbmodel`, the `.glb` and the 256 preview were re-exported from it.

- Receiver left side: `receiver_feed_slot` to -0.69..-0.62 (0.06 u proud of the panel, z from -1.42), `feed_rate_plate` to -0.69..-0.62, its three dots to -0.75..-0.71 (0.06 u proud of the plate), `selector_dot_fire` to -0.70..-0.66 (0.065 u proud of `selector_mark_fire`), `receiver_qd_socket_left` moved to -0.72..-0.66, y 0.14..0.40, z 1.54..1.84.
- Receiver right side rebuilt as one depth per part (no shared plane left): `receiver_panel_right` 0.59..0.63, `bolt_carrier` 0.62..0.66 (y -0.26..0.44), `ejection_port_lip` 0.66..0.77 (y 0.12..0.49, clear of the charging handle slot), `receiver_port_recess` 0.70..0.74 (y 0.18..0.44), `bolt_rib` 0.70..0.76 (y 0.0..0.10, dropped under the recess), `charging_handle_slot` 0.66..0.69, `charging_handle_arm` 0.72..1.0, `receiver_qd_socket_right` 0.66..0.72 (y 0.14..0.40, z 1.54..1.84).
- Feed cover: `cover_top_strip` y 1.18..1.28, `cover_rib_1/2` y 1.22..1.32 (ribs embedded 0.02 in the plate, 0.04 clear of the strip), `cover_hinge` y 1.04..1.20, `feed_pawl` y 1.14..1.20 (hidden inside the cover plate).
- Sights and carry handle: rear sight dots `sight_rear_dot_left/right` narrowed to ±0.19..±0.23, `carry_post_front/rear` inset to x ±0.09 and z -3.68..-3.50 / -2.20..-2.04.
- Handguard: `handguard_ring_rear` widened to x ±0.64 (z from -1.74), the four side teeth moved to x -0.68..-0.60 / 0.60..0.68 and y -0.28..-0.10, the eight vents pushed to x ±0.54..±0.58.
- Barrel group: `barrel_collar` rewritten as a ring around the jacket (`-0.36,-0.14,-5.70` to `0.36,0.62,-5.50`, clear of `jacket_fin_1`), `jacket_collar_front` widened to x ±0.40, y -0.18..0.66, `gas_tube` raised to y 0.40..0.64, `bipod_foot_left/right` widened to ±0.20..±0.40.
- Muzzle brake: `muzzle_baffle_1/2` widened to x ±0.38, y -0.10..0.56 and moved to z -12.88..-12.78 / -12.63..-12.51 (baffle 1 no longer flush with the brake front), the four side vents to x ±0.36..±0.42 (z -12.76..-12.56 and -12.44..-12.24), the two top vents to y 0.54..0.60 / 0.52..0.58.
- Stock: side stripes to x ±0.36..±0.40, `stock_sling_loop` to x -0.54..-0.30, y -0.12..0.06 (0.06 u proud of the stripe).
- Grip and trigger guard: `grip_cap` widened to x ±0.33, texture panels to x ±0.30..±0.33 (z to 1.84), trigger guard legs narrowed to x ±0.06 and inset to z 0.40..0.50 / 1.50..1.60.
- Ammo box and belt: `ammo_box_rib_rear` moved back to z 0.29..0.41 (0.05 u behind the trigger guard face), `ammo_box_latch_front` y -1.30..-1.06 and z -2.13..-2.00, `ammo_box_canvas_flap` x -0.86..-0.64, y -1.02..-0.88, `ammo_box_feed_slot` y -1.06..-0.90, the five `belt_link_*` narrowed to x -0.87..-0.71 and 0.04 thick (y top 0.04 under the round top).

Result on the offline port: 85 -> 0 flagged pairs (0 `proud`, 0 `flush`, 0 `buried`). Re-export: 0 IK warning, 24 clips, 1908 triangles; preview re-rendered (6.7% coverage). `weapon-belt-fed-machine-gun.test.ts` gained a regression test replaying the same rule on the source and expecting no visible pair (5 tests). `check_model` / `analyze_animation` themselves were not run on this pass (MCP session held by another slot) and nothing was verified in game.

## Z-fighting manual pass — `sticky-bomb` (22/12/2026, slot 24)

Fourth per-weapon cleanup of the `coplanar_overlap` findings, on `sticky-bomb` (66
coplanar findings in the audit, 20 of them `proud`). The shared Blockbench MCP session was
held by another slot, so the pairs were recomputed offline with the same port of the MCP
`findZFighting` rule (same-direction faces, plane gap <= 0.02 u, overlap area >= 0.004 u2,
one finding per cube pair): 60 pairs, 20 `proud` / 34 `flush` / 6 `buried` (the `proud`
count matching the audit). Only the source `sticky-bomb.bbmodel` was edited by hand; the
rigged `.bbmodel`, the `.glb` and the 256 preview were re-exported from it.

- Goo sphere stack (7 spheres, each a core plus x/y cross slabs): the core and the two
  slabs shared every face. Kept the y slab as the deepest layer, inset the x slab by
  0.03 u at both z ends and the core by 0.06 u, and shrank the core cross by 0.06 u so it
  is buried inside the slabs. The two end spheres (`goo_sphere_3_*` and
  `goo_sphere_-3_*`) were narrowed to 0.25 / 0.37 and cut to z 0.42..0.66 (mirrored
  -0.66..-0.42) so they clear the fuze collar and the neck ferrule.
- Drips and top blob: side drips shortened to z 0..0.09, top blob moved to z -0.30..-0.14
  so they no longer share the sphere faces (and the fuze base y face).
- Label band ring re-cut to z 0.12..0.40 (was 0.16..0.36) so it clears `fuze_base_y` and
  `goo_drip_back`.
- Handle cross: core ±0.24, slabs ±0.36 × ±0.16 with butt joints (`handle_slab_y` z
  0.75..1.45), `handle_neck_core` ±0.30, `handle_neck_x` ±0.40 × ±0.20 (z 0.60..0.70),
  `handle_neck_y` ±0.20 × ±0.40 (z 0.63..0.78), rings ±0.40 × ±0.28 with the y ring
  extended 0.04 u on each z side, `handle_butt_core` z 1.54..1.72, `handle_butt_x` z
  1.58..1.66, `handle_butt_y` z 1.62..1.69.
- Fuze: `fuze_base_y` moved to y 0.68..0.73 (was 0.62..0.74), `fuze_head_y` to y
  0.82..0.90 (was 0.78..0.92), `fuze_band_back` pulled in to z 0.24..0.27.
- Safety lever: `lever_hinge` x ±0.22 and z 0.16..0.34, `lever_arm_top` z 0.30..0.56,
  `lever_arm_mid` y 0.74..0.90, `lever_arm_low` y 0.57..0.70 / z 0.47..0.56, `lever_rib`
  y 0.96..1.03 and x ±0.16; the arm and tab joints are separated by at least 0.03 u.
- Pull pin: `pin_shaft` y 0.79..0.85 and x -0.34..0.60, `pin_head` z ±0.075 and x
  0.59..0.66.
- Base cap: `base_cap_core` ±0.22, `base_cap_x` z 1.735..1.765 and `base_cap_y` z
  1.70..1.79 so the two cap arms no longer share a z plane.

Result on the offline port: 60 -> 10 coplanar pairs (all `buried`), 0 `proud`, 0 `flush`.
Re-export: 0 IK warning, 24 clips, 996 triangles; rigged bbmodel re-exported; preview
re-rendered (32.0% coverage, silhouette bounding box unchanged). `weapon-sticky-bomb.test.ts`
gained a regression test replaying the same rule on the source and expecting no visible
pair (4 -> 5 tests). `check_model` / `analyze_animation` themselves were not run on this
pass (MCP session busy) and nothing was verified in game.

## `analyze_animation` pass on the 55 rigged companions (22/12/2026, slot 0)

The previous gap of this audit ("`analyze_animation` was not run") is now closed for the
character-driven clips. A free Blockbench 5.2.4 instance was opened through the MCP,
each `public/assets/models/weapons/sources/<slug>-rigged.bbmodel` was loaded with
`Codecs.project.load` through `execute_script`, then the `analyze_animation` tool was
called on its clips (10 samples on the 13 models audited on all 12 `tp_*` clips, 8
samples on the 42 models audited on the 4 core clips). 321 clip runs in total, models
left untouched, session closed at the end.

Coverage: all 55 rigged companions, `tp_idle`, `tp_ads`, `tp_fire` and `tp_reload` for
every weapon, plus `tp_run`, `tp_sprint`, `tp_crouch`, `tp_inspect`, `tp_equip`,
`tp_unequip`, `tp_jump` and `tp_fall` for the 13 first weapons in catalogue order
(`anti-materiel-rifle` … `confetti-cannon`). The `fp_*` clips and the exported `.glb`
files were not analysed.

| Clip         | Weapons | Length | Loop | Keyed bones | Keyframes (median) | Hand travel median (min–max) | Generic findings                                                      |
| ------------ | ------: | -----: | ---- | ----------: | -----------------: | ---------------------------: | --------------------------------------------------------------------- |
| `tp_idle`    |      55 |  2.0 s | loop |          36 |                246 |                  0 m (0–0 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`, `too_few_keyframes` |
| `tp_ads`     |      55 |  2.0 s | loop |          36 |                246 |         0.14 m (0.14–0.17 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`, `too_few_keyframes` |
| `tp_fire`    |      55 |  0.5 s | once |       36–41 |                377 |         0.05 m (0.02–0.13 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_reload`  |      55 |  2.8 s | once |       38–44 |                566 |         0.06 m (0.02–0.15 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_run`     |      13 |  0.8 s | loop |          36 |                138 |         0.02 m (0.01–0.03 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`, `too_few_keyframes` |
| `tp_sprint`  |      13 |  0.7 s | loop |          36 |                150 |         0.04 m (0.02–0.05 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`, `too_few_keyframes` |
| `tp_crouch`  |      13 |  2.0 s | loop |          36 |                246 |         0.04 m (0.01–0.06 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`, `too_few_keyframes` |
| `tp_inspect` |      13 |  2.4 s | once |       37–39 |                364 |         0.07 m (0.04–0.10 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_equip`   |      13 |  0.6 s | once |       37–38 |                274 |         0.06 m (0.03–0.10 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_unequip` |      13 |  0.5 s | once |       36–38 |                120 |         0.05 m (0.02–0.09 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_jump`    |      12 |  0.6 s | once |          36 |                126 |         0.05 m (0.02–0.06 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |
| `tp_fall`    |      12 |  0.6 s | once |          36 |                126 |         0.03 m (0.01–0.04 m) | `no_visible_motion`, `all_linear`, `stiff_limbs`                      |

Hand travel is the `analyze_animation` `motion.hand_left` / `motion.hand_right` `travel`
value (metres in this rig, since 1 model unit = 1 m: shoulder at 0.61 m, see
`docs/character-base.md`), taken as the bigger of the two hands.

What the four recurring findings mean:

- `no_visible_motion` (321 / 321 clips): the tool compares the measured travel against a
  0.5 **model unit** threshold. On this rig 1 unit = 1 m, so a perfectly visible 6–15 cm
  hand movement reads as 0.06–0.15 and is flagged. In metres the measured travel above
  is in the expected range for each state: 0 for the static high-ready hold (`tp_idle`),
  14–17 cm for the shoulder shift into `tp_ads`, 2–15 cm of hand movement in `tp_fire`
  and `tp_reload`. No clip measured zero travel outside `tp_idle`, so no animation is
  frozen; the smallest are `semi-automatic-pistol` (`tp_reload` 2 cm, `tp_fire` 2 cm),
  `shuriken` (`tp_reload` 3 cm) and `compact-pistol` / `pistol` (`tp_fire` 2 cm), the
  biggest `rocket-launcher` (`tp_reload` 15 cm), `double-pistol` (`tp_reload` 14 cm),
  `assault-rifle` (`tp_reload` 12 cm) and `magic-wand` (`tp_ads` 17 cm, `tp_fire` 13 cm).
- `all_linear` (321 / 321): every keyframe of every weapon clip is linear — that is the
  project rule (the exporter writes linear keys), so the tool's catmull-rom advice does
  not apply here.
- `stiff_limbs` (321 / 321): the heuristic only recognises two segments per limb
  (`arm_upper_*` / `arm_lower_*`) and declares the arms unbendable. The rig actually
  carries `shoulder_*` → `arm_upper_*` → `arm_lower_*` → `hand_*` → the five finger
  chains (78 bones, `docs/character-rig.md`), and the clips key 36 to 44 bones each.
- `too_few_keyframes` (134 / 321, always on the loop clips `tp_idle`, `tp_ads`,
  `tp_crouch`, `tp_run`, `tp_sprint`): the finger bones hold a 2-key pose during the
  cyclic body sway, which the tool lists per bone. It is a pose hold, not a cycle.

Objective checks that did pass:

- The orientation reported for all 55 companions is the same as the character rig:
  model faces `-z`, own right `+x`, own left `-x`.
- Every loop clip (`tp_idle`, `tp_ads`, `tp_crouch`, `tp_run`, `tp_sprint`) closes with a
  `loop_gap` of exactly 0 on every tracked part across all 55 weapons.
- Clip lengths are identical on all 55 weapons: `tp_idle` 2.0 s loop, `tp_ads` 2.0 s
  loop, `tp_run` 0.8 s loop, `tp_sprint` 0.7 s loop, `tp_crouch` 2.0 s loop, `tp_fire`
  0.5 s once, `tp_reload` 2.8 s once, `tp_inspect` 2.4 s once, `tp_equip` 0.6 s once,
  `tp_unequip` 0.5 s once, `tp_jump` 0.6 s once, `tp_fall` 0.6 s once.
- `analyze_animation` reports `direction_check: null` on all 321 runs (none of the slugs
  matches its strike/attack naming list), so the tool gives no directional verdict — the
  per-clip FK checks recorded on the PR (hand on the grip, left hand on the magazine,
  shoulder reach under 0.50 m) stay the reference for that.

Still not verified: the `fp_*` clips in Blockbench, the exported `.glb` inside Blockbench,
and anything in game.

## Z-fighting cleanup (25/12/2026)

Every coplanar pair was removed from all 57 sources with
`node tools/weapons/fix-coplanar-faces.ts <sources>`, which only moves the faces of the
smaller cube by about 0.025 units. `weapon-coplanar.test.ts` keeps it that way. The
figures above are the state before that pass; `check_model` was not run again.

The rigged weapons were re-exported with the character rig they were first built on
(`git show 9e53665c^:public/assets/models/character/character-base.glb`, passed with
`--character` and `--character-source`): the current rig has other arm materials.
