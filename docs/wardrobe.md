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
- Nothing is free except the base soldier (the first outfit of the kingdom,
  `DEFAULT_LOOK`) and the collection "Bots du Royaume" (`FREE_PIECES`): the
  bots are dressed by the game, not by a player. Every other piece is sold in
  ROY (below).
- TOUT RETIRER empties the eight slots at once: the bare soldier.
- The first-person arms (`render/weapon-view.ts`) have the bones of the soldier:
  they wear the sleeves (`haut`) and gloves (`gants`) of the look, as copies. A
  top without sleeves leaves the arms as exported.

## The shop

Prices are in `src/game/data/wardrobe.ts` (`WARDROBE_RARITIES`, `piecePrice`),
the API in `server/wardrobe-api.ts`. The rarity is the one of the collection.

| Rarity     | Colour | Piece (ROY) | Outfit of 8 |
| ---------- | ------ | ----------- | ----------- |
| Commune    | grey   | 120         | 960         |
| Rare       | blue   | 300         | 2 400       |
| Épique     | violet | 700         | 5 600       |
| Légendaire | gold   | 1 500       | 12 000      |

| Rarity     | Collections                                                                                  |
| ---------- | -------------------------------------------------------------------------------------------- |
| Commune    | royaume (outfits 2 to 10)                                                                    |
| Rare       | gendarmerie, romains, pirates, mécaniciens, explorateurs, survivants                         |
| Épique     | chevaliers, samouraïs, alchimistes, cultes, steampunk, cyberpunk, biomécaniques, saisonniers |
| Légendaire | gardiens, élémentaires, esprits, rainette                                                    |

An hour of play is about 3 500 ROY gross the first day (the cap of 5 000 a
day is reached around wave 15): a common outfit is a quarter of it, a
legendary one two days at the cap.

- The look stays in the browser (`src/ui/hooks/use-wardrobe.ts`), but the
  game only receives pieces owned or free (`ownedLook`, `Game.setLook`): an
  old save wearing a piece the player does not own falls back to the default
  of the slot.
- Ownership is kept by the server (`GET /api/wardrobe`,
  `POST /api/wardrobe/purchases { piece }`), on the model of the skins: the
  client names a piece, the server decides the price and pays the ROY bank.
  A `GET` answering 404 (a server without the route) means everything is
  free.
- In the wardrobe, a piece not owned is greyed with a padlock and its price,
  tried on in the preview when clicked, and bought on a confirmation.
