# World destruction

`data/destructibles.ts` lists what breaks, by structure definition id; anything else is indestructible. An entry has a `durability` (one shot deals one), an optional `resistance`, damage `states` and `topples`. `DestructibleRegistry.register` validates and adds entries.

`systems/destruction-system.ts` applies shots and blasts. A destroyed structure is removed from the `World`, with its colliders: collision, line of sight and enemy steering query the world, so nothing is rebuilt. Glass shatters pane by pane.

Every weapon explosion and the missile call `blast()`. At most 40 structures fall per frame; the rest wait for the next ones. Destruction does not chain.

A blast of radius 3 m or more near the ground also digs a crater (`World.crater`): the relief vertices drop, at most 1 m under the natural ground, and the player and enemies follow them. Roads, paths, the line, the shore and the foot of anything built are spared. The view redraws the chunks touched. Around each blast it lays the bare floor of the surface hit (soil, sand, snow, asphalt, concrete), its marks and rubble, and keeps the latest 40; on roads the ground stays level and is only marked. A new run on the same map starts with the ground filled.

`prop-damaged` carries the damage `state`; no damaged model exists yet to show it.
