# SPAS-12: base, parts and attachments

The SPAS-12 of the arms delivery (`Accessoires/spas12.bbmodel`) taken apart,
and the attachments a shotgun may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its iron sights, barrel, pistol grip, trigger and selector, buttplate. It keeps the receiver with its side rails, pins and plates, the magazine tube and its bands, the folding stock integral to the gun (its struts), the polymer pump and its ribs (the pump bone, kept for its clips), the trigger guard and the action lock, its
  6 animations, its `mag` bone and its `mount_*` nodes: the
  3 of the delivery and, new,
  `mount_barrel`, `mount_rear-grip`, `mount_fire`, `mount_buttplate`.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the 5 parts
  rebuild the delivery's model exactly: 41 cubes, and not one pixel of
  the render differs.
- `attachments/<id>.bbmodel`: the 13 attachments of the catalogue
  a shotgun may take. The optics, the muzzle devices, the vertical grip, the
  handguard and the laser and light are laid out from the weapon's own
  islands. The others are the weapon's own part with the mod's addition, in its texture: the barrels from its barrel tube (the short one 0.7 of its length, the long one 1.35, the heavy one thicker with two ribs); the grips from its grip (swells on its sides, a weighted base); the end plates from its own (a rubber pad, a steel plate behind it).
- `parts.json`: each part's and attachment's mount, transform, size, the part
  it hides, and, on a barrel, `muzzle_at`: where the muzzle plane then stands in the barrel's frame, for the muzzle part and the muzzle attachments to follow.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted with only its part swapped, and the
  base whole again. The fire mods are also shown from the right, where the
  selector is.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and the weapon's texture embedded.

The mounts: the muzzle's the barrel's face once the cap is off, the sight's the top of the rail, the side's the outer face of the left flank, the barrel's the rear face of the barrel where it leaves the handguard, the rear-grip's the top of the grip where it meets the receiver, the fire's the top of the trigger, the buttplate's the front face of the end plate.


The SPAS-12 is a pump gun: its cartridges sit in the tube under the barrel, so it has no magazine part, and the delivery gives it no underbarrel mount. Its folding stock is part of the gun: only its end plate is a part. Its barrel is bare, with no cap to take off: it has a barrel and no muzzle part, so the muzzle devices wait, and the muzzle node of the delivery stays for them. Its front sight stands near the muzzle, on the heat shield.
