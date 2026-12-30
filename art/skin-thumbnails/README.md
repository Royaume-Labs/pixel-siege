# Default vignettes

The vignette of the default look of every weapon, its « Standard » card: the
model of the arms delivery with its own texture, rendered in Blockbench in the
framing of the skins' vignettes so the default card reads like the others. The
game serves the copies in
`public/assets/textures/skins/<weapon>/default-icon.png`, which
`tools/weapons/import-skins.ts` writes; a skin of the pack may have a vignette
of its own on `standard-icon.png`.

- `renders/<weapon>-default-icon.png`: the 32 vignettes, 320 × 147, transparent,
  no anti-aliasing, as the skins' vignettes.
- `calibration/<weapon>-<skin>.png`: the same camera on a known skin, to compare
  with `public/assets/textures/skins/<weapon>/<skin>-icon.png`.
- `calibration.json`: the weapon's box in both, in pixels and in percent of the
  frame, and the silhouette overlap (IoU) per weapon.
- `camera.json`: the camera kept for every weapon and each one's zoom.

The camera is orthographic, 72° from the muzzle axis towards the weapon's left
side, 11° above, with Blockbench's preview Brightness at 93 instead of 50. The
weapon's box is fitted into 296 × 123 pixels (a 12-pixel margin) and centred,
which is the rule the skins' vignettes follow. Measured on a known skin per
weapon, the box lands within 0–3 pixels of the vignette and the silhouette
overlap is 0.96–0.99.
