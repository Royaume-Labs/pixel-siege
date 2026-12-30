# Weapons redone with their parts

One folder a weapon, named after its model (`mp5`, `glock17`...), holding
what `tools/weapons/import-attachments.ts` reads:

- `base.bbmodel` and `base.gltf`: the weapon without the parts an attachment
  replaces, its clips and its `mag` bone kept.
- `parts/<part>.bbmodel` and `.gltf`: a part taken out of it, its fixing face
  at the origin. A part bears the name of what its mount replaces, in
  `MOUNT_PARTS` of `src/game/weapons/attachments.ts`: `muzzle`, `sights`,
  `barrel`, `magazine`, `grip` (the rear grip), `stock`, `trigger` (the
  trigger and the selector), `comb` (the top of the stock under the cheek),
  `buttplate` (the end plate of the stock). The mounts that only add,
  `underbarrel` and `side`, have no part.
- `attachments/<id>.bbmodel` and `.gltf`: an attachment the game knows
  (`ATTACHMENTS` in the same file, with the kinds of weapon it fits in
  `fits`), made for the weapon in its own style and painted with the weapon's
  own texture or the palette (`palette.json`). An attachment hides the part
  its mount replaces and nothing else; one that only adds hides nothing.
- `parts.json`: `weapon`, the folder's name; `base.file`; and, for each part
  and each attachment, its `file`, its `mount` (`mount_<mount>`, the eleven
  mounts of `ATTACHMENT_MOUNTS`), its `translation` on the weapon in
  Blockbench units, its `rotation` in degrees, and, for an attachment, the
  `hides`.

The tool refuses an attachment made for a weapon of another kind, one hiding
another part than its mount's, and a part named otherwise than what its
mount replaces.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, as the arms
delivery has: one file, its buffer and its texture embedded. `mp5/` and
`glock17/` are done, with the four and three parts their first mounts
replace; the parts of the five newer categories come with their attachments.
