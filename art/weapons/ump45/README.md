# UMP-45: base, parts and attachments

The UMP-45 of the arms delivery (`Accessoires/ump45.bbmodel`) taken apart,
and the attachments an SMG may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, iron sights, barrel, magazine, pistol grip, stock, trigger and selector, buttplate. It keeps the receiver with its rail teeth, side rails, pins and plates, the trigger guard, the magazine release and the charging handle, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  6 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_fire`, `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 8 parts
  rebuild the delivery's model exactly: 50 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 18 attachments of the catalogue
  an SMG may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the fire mods from its trigger and selector (a polished face, a light shoe on the trigger, three light dots on the selector); the magazines from its own (a block continuing its texture, a drum beneath its neck); the stocks around its own end plate and comb (a hinge and two thin rods, a solid body).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the sight's the top of the rail, the magazine's the top of the magazine where it meets the receiver, the underbarrel's under the forend, centred, the stock's the receiver's rear face, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger, the buttplate's the front face of the end plate.
The delivery had the muzzle at [0, 2.1, -8.6], the magazine at [0, -3.6, -2.6] and the stock at [0, 1, 7.7]: each now sits where its part fixes.

The stock of the UMP-45 is built in one piece, a tube, a body and a toe under its end plate: it has no comb to take a `comb` part, and the catalogue gives an SMG no comb or buttplate attachment yet: the buttplate is a part no attachment replaces. Its muzzle cap is an ordinary cap with four lugs: the model shows no integrated suppressor. The trigger of the delivery sits mostly within the rear of the magazine well: the fire mods show on the trigger's flanks and on the selector, on the right flank.
