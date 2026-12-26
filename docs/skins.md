# Weapon skins

The catalogue and the prices are in `src/game/data/skins.ts`, the shop API in `server/skins-api.ts`.

| Rarity    | Colour | Skin                           | Applies to   | Price (ROY)                   |
| --------- | ------ | ------------------------------ | ------------ | ----------------------------- |
| Common    | grey   | the current look of the weapon | that weapon  | free, owned by everyone       |
| Rare      | blue   | camouflage                     | every weapon | 3000                          |
| Epic      | violet | neon lines that pulse          | every weapon | 7500                          |
| Legendary | gold   | one design and name per weapon | that weapon  | 6000 × the factor of its type |

The factor of each weapon type is `TYPE_FACTORS` in `src/game/data/pricing.ts`.

## Looks

`src/game/render/skin-paint.ts` repaints the base texture of a weapon in the browser, on the same unwrapping, so no image is shipped. To use a hand-made image instead, give the skin a `texture` path under `public/`.

## Security

- The client names a weapon and a skin, nothing else. The server picks the price, checks the balance or has the ROY API debit the signed-in Discord member, and records the ownership in SQLite (`GAMES_DB`, to be kept on a volume).
- A ROY payment is written down before it is sent, and sent again with the same transaction id if its answer is lost: the member pays once.
- In a session, the relay reads each player's worn skins from the database and tells the others. A player cannot claim a skin. A modified client can only repaint its own screen.
- Without `ROY_API_KEY`, each player has 20,000 fictive ROY. What was bought with them does not count once the key is set.
