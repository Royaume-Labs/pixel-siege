# Weapons redone with their parts

One folder a weapon, named after its model (`mp5`, `glock17`...), holding
what `tools/weapons/import-attachments.ts` reads:

- `base.bbmodel` and `base.gltf`: the weapon without the parts an attachment
  replaces, its clips and its `mag` bone kept, and its `muzzle_point` on its
  `weapon` bone, at the muzzle of its barrel: where the barrel wears a cap,
  a little ahead of the cap's face; where it wears none, at the barrel's end.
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
  `hides`. A barrel says too its `muzzle_at`: where the muzzle plane of the
  weapon then stands in the barrel's own frame, in Blockbench units. The
  piece on the muzzle, the part or the device mounted, takes the barrel's
  `translation` plus it, and the shots leave from there: a short barrel
  would else leave the cap floating ahead of it.
- `renders/`: the modeler's, for the eye alone. The game draws the pictures
  it serves itself, through the page `?pictures`.

The tool refuses an attachment made for a weapon of another kind, one hiding
another part than its mount's, a part named otherwise than what its mount
replaces, a barrel without its `muzzle_at` and anything else with one.

Every `.bbmodel` has the `.gltf` Blockbench exported beside it, as the arms
delivery has: one file, its buffer and its texture embedded.

Twenty-four weapons are redone; the eight others, launchers and mêlée, take
no attachment and have no folder. A weapon offers on a mount what its folder
holds: the Remington 870, the SPAS-12 and the Mossberg 500 have no muzzle
piece and take no muzzle device; the bullpups no underbarrel nor stock; the
pistols no comb nor buttplate.
