# M95: base, parts and attachments

The M95 of the arms delivery (`Accessoires/m95.bbmodel`) taken apart,
and the attachments a sniper rifle may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, barrel, magazine, pistol grip, trigger and selector, buttplate. It keeps the bullpup body with its top cover, side rails, pins and plates, the two flared braces, the integrated scope (its tube, bells, mounts and glowing lens), the trigger guard, the magazine release and the bolt handle, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  3 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_fire`, `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 6 parts
  rebuild the delivery's model exactly: 44 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 15 attachments of the catalogue
  a sniper rifle may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the magazines from its own (a block continuing its texture, a drum beneath its neck); the end plates from its own (a rubber pad, a steel plate behind it).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the magazine's the top of the magazine where it meets the receiver, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger, the buttplate's the front face of the end plate.
The delivery had the muzzle at [0, 2.2, -15.6], the magazine at [0, -2.4, 3.6] and the side at [-0.531, 2.25, -6.5]: each now sits where its part fixes.

The M95 is a bullpup: its body is its stock, ending in a wide end plate and with no comb piece, so it has a buttplate and no stock or comb part, and the delivery gives it no underbarrel mount. It has its scope built in: no sight part and no sight mount. The delivery had its side mount on the flank of the barrel; it now stands on the flank of the body. The trigger sits in the open, ahead of the grip: the fire mods show on it.
