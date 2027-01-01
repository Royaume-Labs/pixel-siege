# SVD: base, parts and attachments

The SVD of the arms delivery (`Accessoires/svd.bbmodel`) taken apart,
and the attachments a sniper rifle may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, barrel, magazine, pistol grip, stock, comb, trigger and selector, buttplate. It keeps the receiver and its side rails, pins and plates, the wooden handguard with its band and grooves, the integrated scope (its tube, bells, mounts and glowing lens), the trigger guard, the magazine release and the charging handle, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  5 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_comb`, `mount_fire`, `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 8 parts
  rebuild the delivery's model exactly: 57 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 20 attachments of the catalogue
  a sniper rifle may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the magazines from its own (a block continuing its texture, a drum beneath its neck); the combs from its own (a pad on top, a spacer beneath); the end plates from its own (a rubber pad, a steel plate behind it).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the magazine's the top of the magazine where it meets the receiver, the underbarrel's under the forend, centred, the stock's the receiver's rear face, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the comb's the bottom of the comb, the fire's the top of the trigger, the buttplate's the front face of the end plate.
The delivery had the muzzle at [0, 2.3, -15], the magazine at [0, -4.256, -4.258] and the stock at [0, 0.9, 7.2]: each now sits where its part fixes.

The SVD has its scope built in and the model has no iron sights: no sight part and no sight mount, so the optics of the catalogue wait. Its skeleton stock is a lower bar, a front tang and a butt under an end plate, with a comb bar of its own above: it takes the two combs and the two end plates of the catalogue. The trigger of the delivery sits mostly within the rear of the magazine well: the fire mods show on the trigger's flanks and on the selector, on the right flank.
