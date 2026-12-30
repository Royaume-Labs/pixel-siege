# Glock 17: base, parts and attachments

The Glock 17 of the arms delivery (`Accessoires/glock17.bbmodel`) taken
apart, and the attachments a handgun may take, built in the weapon's own
style.

- `base.bbmodel`: the pistol without its barrel tip, iron sights, magazine,
  grip and trigger. It keeps the frame, the trigger guard, the slide with its
  two serration strips and the red indicator pin, its six animations, its
  `mag` bone and its `mount_*` nodes: the four of the delivery and, new,
  `mount_rear-grip` and `mount_fire`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the five parts rebuild
  the delivery's model exactly: 17 cubes, and not one pixel of the render
  differs.
- `attachments/<id>.bbmodel`: the eight attachments of the catalogue a handgun
  may take. The red dot, the muzzle devices, the laser and light are laid out
  from the weapon's own islands; the extended magazine is the pistol's own
  magazine lengthened by a block that continues its texture, its base plate
  moved to the new bottom; the two fire mods are the weapon's own trigger with
  the mod's touch, a polished face for the trigger job, a light shoe in front
  for the match.
- `parts.json`: each part's and attachment's mount, transform, size, and the
  part it hides.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The magazine's mount is the top of the magazine where it meets the receiver;
the delivery had it at the magazine's bottom. The muzzle's mount is the
slide's front face once the barrel tip is off, the sight's the slide's top at
its rear, the side's the slide's left flank, the grip's its top where it
meets the frame, the trigger's its top.

A pistol has no selector, and its barrel shows only as the tip the muzzle
devices replace: the trigger is the trigger alone, and there is no barrel
part. The catalogue gives a handgun no rear-grip attachment yet: the grip is
a part no attachment replaces.
