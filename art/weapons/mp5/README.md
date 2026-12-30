# MP5: base, parts and attachments

The MP5 of the arms delivery (`Accessoires/mp5.bbmodel`) taken apart, and the
attachments an SMG may take, built in the weapon's own style.

- `base.bbmodel`: the weapon without its muzzle cap, iron sights, magazine and
  stock. It keeps the receiver, forend, cocking tube, barrel, grip, cocking
  handle, its six animations and its `mount_*` nodes.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the four parts rebuild the
  delivery's model exactly.
- `attachments/<id>.bbmodel`: the ten attachments of `attachments.json` an SMG
  may take, in the delivery's ids. Grey‑purple metal, dark steel, polymer, the
  one‑texel light strips and the one red texel: all sampled from the weapon's
  own texture islands, nothing painted.
- `parts.json`: each part's and attachment's mount, transform, size, and the
  part it hides.
- `renders/`: the three‑quarter view of the vignettes (orthographic, 72° and
  11°, no anti‑aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted, and the base whole again.

The magazine's mount is the top of the magazine where it meets the receiver;
the delivery had it at the magazine's bottom. The stock's mount is the
receiver's rear face, the muzzle's the barrel's face once the cap is off, the
side's the outer face of the forend's rail.
