# FAMAS: base, parts and attachments

The FAMAS of the arms delivery (`Accessoires/famas.bbmodel`) taken apart,
and the attachments a rifle may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, iron sights, barrel, magazine, pistol grip, trigger and selector, buttplate. It keeps the bullpup body with its rails, pins and plates, its built-in fore grip, the carry handle and its two supports, the trigger guard, the magazine release and the charging handle, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  4 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_fire`, `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 7 parts
  rebuild the delivery's model exactly: 41 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 19 attachments of the catalogue
  a rifle may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the fire mods from its trigger and selector (a polished face, a light shoe on the trigger, three light dots on the selector); the magazines from its own (a block continuing its texture, a drum beneath its neck); the end plates from its own (a rubber pad, a steel plate behind it).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the sight's the top of the rail, the magazine's the top of the magazine where it meets the receiver, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger, the buttplate's the front face of the end plate.
The delivery had the muzzle at [0, 2, -9], the magazine at [0, -3, 3] and the side at [-1.062, 3, -4]: each now sits where its part fixes.

The FAMAS is a bullpup: its body is its stock, with an end plate and no comb piece, so it has a buttplate and no stock or comb part. The delivery gives it no underbarrel mount: the handguard and the vertical grip of the catalogue wait for one. Its sights are the two posts of the carry handle.
