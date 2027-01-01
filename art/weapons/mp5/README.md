# MP5: base, parts and attachments

The MP5 of the arms delivery (`Accessoires/mp5.bbmodel`) taken apart, and the
attachments an SMG may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, iron sights, barrel,
  magazine, pistol grip, trigger and selector, stock struts and buttplate. It
  keeps the receiver, forend, cocking tube and handle, trigger guard, its six
  animations, its `mag` bone and its `mount_*` nodes: the six of the delivery
  and, new, `mount_barrel`, `mount_rear-grip`, `mount_fire` and
  `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the eight parts rebuild
  the delivery's model exactly: 48 cubes, and not one pixel of the render
  differs.
- `attachments/<id>.bbmodel`: the eighteen attachments of the catalogue an SMG
  may take. The optic, the muzzle devices, the vertical grip, the magazines
  and the laser and light are laid out from the weapon's own islands, as
  before. The eight of the new mounts are the weapon's own part with the
  mod's addition, in its texture: the three barrels from its barrel tube (the
  short one 0.7 of its length, the long one 1.35, the heavy one thicker with
  two ribs), the two grips from its grip (swells on its sides, a weighted
  base), the two fire mods from its trigger and selector (a light shoe on the
  trigger, three light dots on the selector), and the folding stock as a hinge
  and two thin rods to the weapon's own buttplate.
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands
  in the barrel's frame, for the muzzle part and the muzzle attachments to
  follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The magazine's mount is the top of the magazine where it meets the receiver;
the delivery had it at the magazine's bottom. The muzzle's mount is the
barrel's face once the cap is off, the side's the outer face of the forend's
rail, the barrel's the rear face of its tube where it leaves the forend, the
grip's its top where it meets the receiver, the trigger's its top, the
stock's the receiver's rear face, the buttplate's its front face.

Two things of the delivery are left as they are, so that the reassembly stays
identical: the stock of the MP5 is two struts and an end plate, so it has no
comb to take a `comb` part, and the catalogue gives an SMG no comb or
buttplate attachment yet: the buttplate is a part no attachment replaces. The
trigger of the delivery sits enclosed in the top block of the magazine: the
fire mods show on the selector alone, on the right flank.
