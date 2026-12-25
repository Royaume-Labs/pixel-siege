# Equipment compatibility

Asset-side rules for the equipment runtime to enforce. The game data in `src/`
does not hold the new ones yet.

## Method

Static audit of the `.bbmodel` cubes in the rest pose. Cubes are compared only on
the same rig segment (head, torso, each arm, each leg); segments meeting at a
joint overlap by design, as in the base body. Where one asset is worn over
another, the outward faces of the outer one must stay outside the inner one.

## Bodies

`tools/character/fit-equipment.ts <body.bbmodel>` pushes the horizontal faces
past a body and the layers worn under them. The shared sources are fitted to the
male body of `agent/feat/character-animations`; the female fits are written with
`--out public/assets/models/character/sources/female` and exported to
`models/character/female/`. Both fits leave nothing clipping in the rest pose.
The female body is not in the game yet, so `femaleModel` is declared but unused.

Worn previews: `tools/character/render-worn-previews.ts <body.bbmodel> <variant>`.

## Runtime

`Game.setEquipment(ids)` refuses invalid combinations, then each model segment
moves onto the rig node it is named after. Pack and vest offsets come from
`getMountOffset`. Head items are hidden in first person, arm and hand items
follow the character arms (hidden while a weapon view draws its own), packs and
`neck-protector` are hidden in first person, and closed
footwear hides the base feet. `?equipment=id,id` tries a loadout in development.
`propeller_spin` loops; `gaiter_pull_down` plays between two waves. The wardrobe's
camouflage choice swaps the texture variants. Gloves, watch and bracelet also
show on the arms of the weapon models (hands and wrists only in first person).

## Layer order (inner to outer)

- 1: `balaclava`, `combat-shirt`, `field-jacket`, `hoodie`, `t-shirt`, `tactical-jacket`, `thermal-sweater`
- 1.5: `cargo-pants`, `combat-pants`, `combat-shorts`
- 2: `combat-boots`, `dog-tags`, `face-mask`, `fingerless-gloves`, `flip-flops`, `gas-mask`, `hard-knuckle-gloves`, `light-shoes`, `tactical-gloves`, `tactical-sneakers`, `winter-boots`, `winter-gloves`
- 2.1: `gaiters`
- 2.2: `knee-pads`
- 2.3: `shin-guards`
- 2.4: `thigh-pads`
- 2.5: `armband`, `neck-gaiter`, `shemagh`, `tactical-belt`
- 2.55: `paracord-bracelet`, `tactical-watch`
- 2.6: `forearm-guards`
- 2.7: `elbow-pads`
- 2.8: `id-holder`
- 2.9: `reflective-band`
- 3: `baby-bonnet-propeller`, `ballistic-vest`, `bandana`, `beanie`, `beret`, `chest-rig`, `field-hat`, `military-cap`, `military-helmet`, `plate-carrier`, `tactical-helmet`, `traffic-cone-hat`, `ushanka`
- 3.05: `custom-logo-patch`, `flag-patch`, `name-tape`, `rank-chevron`, `unit-patch`
- 3.1: `back-plate`
- 3.2: `groin-protector`
- 3.3: `neck-protector`
- 3.4: `side-plates`
- 3.5: `helmet-cover`, `shoulder-pads`
- 3.6: `dump-pouch`, `holster`, `knife-sheath`, `magazine-pouches`, `tourniquet-pouch`, `utility-pouch`
- 3.65: `decorative-grenade`
- 3.7: `carabiners`
- 3.75: `canteen`
- 3.8: `radio-unit`
- 3.9: `binoculars`
- 4: `assault-backpack`, `hydration-pack`, `patrol-pack`, `radio-backpack`, `tactical-goggles`
- 4.1: `bedroll`, `tactical-headset`
- 4.2: `folding-shovel`, `night-vision-goggles`
- 5: `rain-poncho`

## Refused combinations

Beyond one item per slot and the `conflictsWith` lists already in
`character-equipment.ts`:

- `military-cap`, `beanie`, `field-hat`, `baby-bonnet-propeller`, `beret`, `bandana`, `ushanka`, `traffic-cone-hat` with `balaclava`, `gas-mask`, `tactical-headset`, `tactical-goggles`, `night-vision-goggles`
- `baby-bonnet-propeller` with `face-mask`, `neck-gaiter`, `shemagh`
- `helmet-cover` with `military-cap`, `beanie`, `field-hat`, `baby-bonnet-propeller`, `beret`, `bandana`, `ushanka`, `traffic-cone-hat`
- `gas-mask` with `neck-gaiter`, `shemagh`, `tactical-helmet`, `military-helmet`, `helmet-cover`
- `neck-gaiter` with `balaclava`, `face-mask`
- `back-plate` with `assault-backpack`, `hydration-pack`, `radio-backpack`, `patrol-pack`
- `neck-protector` with `hoodie`
- `neck-protector` with `back-plate`, `name-tape`
- `bedroll` with `canteen`, `dump-pouch`, `folding-shovel`
- `carabiners` with `decorative-grenade`
- `id-holder` with `forearm-guards`
- `helmet-cover` with `tactical-goggles`, `tactical-headset`, `night-vision-goggles`
- `face-mask` with `balaclava`

## Offsets when a host is worn (mm, x y z)

- On a pack: `bedroll` moves 0, 560, 8; `folding-shovel` moves 0, 0, 186.
- On a vest: chest patches and the name tape move 0, 0, -31.
- Without a vest: `radio-unit` moves 0, 0, 31.

## Patch slots (world position in mm)

On clothing:

| Node                      | Position        |
| ------------------------- | --------------- |
| `mount_patch_chest_right` | 92, 1382, -141  |
| `mount_patch_chest_left`  | -92, 1382, -141 |
| `mount_patch_name`        | 0, 1441, -141   |
| `mount_patch_arm_right`   | 302, 1332, 0    |
| `mount_patch_arm_left`    | -302, 1332, 0   |

On vests:

| Node                      | Position        |
| ------------------------- | --------------- |
| `mount_patch_chest_right` | 92, 1382, -172  |
| `mount_patch_chest_left`  | -92, 1382, -172 |
| `mount_patch_name`        | 0, 1441, -172   |

## Texture variants

A variant is a second bitmap `<material>-<variant>.png` next to the original; the
model is shared. Clothing ships `woodland`, `desert`, `urban` and `snow`.

## Clips

- `baby-bonnet-propeller`: `propeller_spin` (0.8 s, loop).
- `neck-gaiter`: `gaiter_pull_down` (0.4 s, hold); rest pose is pulled up.
