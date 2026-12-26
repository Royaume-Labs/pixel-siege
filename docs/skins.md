# Weapon skins

The skins are the owner's pack: `tools/weapons/import-skins.ts` copies their textures to `public/assets/textures/skins/` and writes `src/game/data/skin-catalogue.json`. Prices are in `src/game/data/skins.ts`, the shop API in `server/skins-api.ts`.

Each weapon keeps its base look ("Standard", common, free). On top of it, per weapon: the skins made for that weapon, and 19 universal skins, bought once for every weapon.

| Rarity    | Colour | Base price (ROY) | Skin of one weapon | Universal skin |
| --------- | ------ | ---------------- | ------------------ | -------------- |
| Common    | grey   | 500              | × type factor      | × 3            |
| Rare      | blue   | 1,500            | × type factor      | × 3            |
| Epic      | violet | 4,000            | × type factor      | × 3            |
| Legendary | gold   | 10,000           | × type factor      | × 3            |

The base prices are the ones proposed in the pack. The factor of each weapon type is `TYPE_FACTORS` in `src/game/data/pricing.ts`.

## Textures

Each skin uses the unwrapping of the base texture. An animated one stacks its frames in one image: the game moves the texture, not the UVs. Textures are only loaded for the skins seen; the shop lists small icons.

## Security

- The client names a weapon and a skin, nothing else. The server picks the price, checks the balance or has the ROY API debit the signed-in Discord member, and records the ownership in SQLite (`GAMES_DB`, to be kept on a volume).
- A ROY payment is written down before it is sent, and sent again with the same transaction id if its answer is lost: the member pays once.
- In a session, the relay reads each player's worn skins from the database and tells the others. A player cannot claim a skin. A modified client can only repaint its own screen.
- Without `ROY_API_KEY`, each player has 100,000 fictive ROY. What was bought with them does not count once the key is set.
