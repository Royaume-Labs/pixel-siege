# World destruction

`data/destructibles.ts` lists what breaks, by structure definition id; anything else is indestructible. An entry has a `durability` (one shot deals one), an optional `resistance`, damage `states` and `topples`. `DestructibleRegistry.register` validates and adds entries.

`systems/destruction-system.ts` applies shots and blasts. A destroyed structure is removed from the `World`, with its colliders: collision, line of sight and enemy steering query the world, so nothing is rebuilt. Glass shatters pane by pane.

Every weapon explosion and the missile call `blast()`. At most 40 structures fall per frame; the rest wait for the next ones. Destruction does not chain.

`prop-damaged` carries the damage `state`; no damaged model exists yet to show it.
