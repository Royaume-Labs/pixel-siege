# Wardrobe of the soldier

The soldier is a bare body (`models/character/player-soldier.glb`, skeleton and
clips) dressed with one piece per slot, from any collection
(`models/wardrobe/<collection>.glb`).

## Importing a delivery

```bash
node tools/character/import-wardrobe.ts <unzipped wardrobe folder>
```

It reads `collections.json`, `COLLECTIONS.txt` and each collection's
`catalogue.json` and `.gltf`, and writes the models and
`src/game/data/wardrobe-catalogue.json`. A new collection needs its file name
in the `FILES` table of the tool.

## In the game

- A look is eight piece ids, `''` for an empty slot (`src/game/data/wardrobe.ts`).
  It is kept in the browser and sent with the player rows to the other players.
- `render/soldier-look.ts` hangs the nodes `<piece>__<bone>` under their bones,
  for the run, the other players, the arrival and the wardrobe preview.
- Everything is free. `LOCKED_PIECES` lists what can be tried on but not worn.
- The first-person arms come with the weapon models and do not follow the look.
