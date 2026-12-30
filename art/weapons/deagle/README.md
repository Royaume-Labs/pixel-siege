# Desert Eagle: base, parts and attachments

The Desert Eagle of the arms delivery (`Accessoires/deagle.bbmodel`) taken apart,
and the attachments a handgun may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, iron sights, magazine, pistol grip, trigger and selector. It keeps the tan frame, the trigger guard, the red indicator pin, the slide with its two serration strips and its top rib, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  4 of the delivery and, new,
  `mount_rear-grip`, `mount_fire`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 5 parts
  rebuild the delivery's model exactly: 18 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 8 attachments of the catalogue
  a handgun may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the magazines from its own (a block continuing its texture, a drum beneath its neck).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the sight's the top of the rail, the magazine's the top of the magazine where it meets the receiver, the side's the outer face of the left flank, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger.
The delivery had the muzzle at [0, 2, -6.6], the sight at [0, 2.7, 0.9] and the magazine at [0, -2.244, 0.948]: each now sits where its part fixes.

A pistol has no selector, and its barrel shows only as the tip the muzzle devices replace: the trigger is the trigger alone, and there is no barrel part. The sight mount stands on the rib along the top of the slide, where the red dot has its length; the delivery had it at the rear of the slide, behind the rib. The catalogue gives a handgun no rear-grip attachment yet: the grip is a part no attachment replaces.
