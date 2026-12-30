# Glock 17: base, parts and attachments

The Glock 17 of the arms delivery (`Accessoires/glock17.bbmodel`) taken apart,
and the attachments a handgun may take, built in the weapon's own style.

- `base.bbmodel`: the pistol without its barrel tip, iron sights and magazine.
  It keeps the frame, the grip and its stripes, the trigger and its guard, the
  slide with its two serration strips, the red indicator pin, its six
  animations and its `mount_*` nodes.
- `parts/<part>.bbmodel`: each detached part, its fixing face at the origin,
  with the weapon's texture. Put back at its mount, the three parts rebuild
  the delivery's model exactly (17 cubes, and not one pixel of the render
  differs).
- `attachments/<id>.bbmodel`: the six attachments of `attachments.json` a
  handgun may take, in the delivery's ids. Grey-purple metal, dark steel,
  polymer, the one-texel light strips and the one red texel: all sampled from
  the weapon's own texture islands, nothing painted. The extended magazine is
  the pistol's own magazine lengthened by a block that continues its texture,
  its base plate moved to the new bottom.
- `parts.json`: each part's and attachment's mount, transform, size, and the
  part it hides.
- `renders/`: the three-quarter view of the vignettes (orthographic, 72° and
  11°, no anti-aliasing, twice the vignette's size): the base stripped, each
  part alone, each attachment mounted, and the base whole again.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, one file with
its buffer and its texture embedded, as the arms delivery has.

The magazine's mount is the top of the magazine where it meets the receiver;
the delivery had it at the magazine's bottom. The muzzle's mount is the
slide's front face once the barrel tip is off, the sight's the slide's top at
its rear, the side's the slide's left flank.
