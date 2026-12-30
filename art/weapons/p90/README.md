# P90: base, parts and attachments

The P90 of the arms delivery (`Accessoires/p90.bbmodel`) taken apart,
and the attachments an SMG may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its barrel, pistol grip, trigger and selector. It keeps the bullpup shell with its rails, pins and plates, its built-in fore grip, its integrated reflex sight and its glowing reticle, the translucent magazine on top and its brass strip, the charging handle, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  2 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_fire`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 3 parts
  rebuild the delivery's model exactly: 36 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 9 attachments of the catalogue
  an SMG may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the fire mods from its trigger and selector (a polished face, a light shoe on the trigger, three light dots on the selector).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger.
The delivery had the side at [-1.121, 0.95, -3]: each now sits where its part fixes.

The P90 is a bullpup whose reflex sight is built in and whose magazine lies on top, translucent: it has no iron sights, no detachable magazine, no stock and no underbarrel mount. Its barrel is a plain tube with no cap to take off: it has a barrel and no muzzle part, so the suppressor and the compensator wait, and the muzzle node of the delivery stays for them. Its rear grip is the grooved section of the shell behind the trigger.
