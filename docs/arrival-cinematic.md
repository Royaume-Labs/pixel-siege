# Arrival cinematic (Operation Royaume)

Every new run starts in the air, at night: a drone shot around the aircraft, the
flight in first person, the jump, the fall and the parachute, then wave 1.

| Where                              | What                                       |
| ---------------------------------- | ------------------------------------------ |
| `systems/drop/`                    | clock and players, run by the host         |
| `render/drop-view.ts`, `drop-*.ts` | aircraft, camera, flare and crowd          |
| `run/arrival.ts`                   | ties it to the run                         |
| `ui/components/drop-overlay.tsx`   | wording and prompts                        |
| `ui/hooks/use-drop-music.ts`       | the owner's track, streamed from their CDN |

The models are in `public/assets/models/cinematic/`, their sources in
`art/cinematic/`. When the track does not load, the game plays its own theme.

## Opening shot

About 10 s between the briefing and the flight, for both aircraft: a drone
camera flies over the aircraft, circles it, closes in, passes through the hull
and ends in the player's eyes. The countdown starts once it arrives. Online,
everyone sees the same flight, then ends in their own character.

## Online mode: cargo plane (1 to 12 players)

The menu mode picks the aircraft, not the player count: a player alone in an
online game gets the cargo plane, with the other seats empty.

Large open hold, two facing benches of 6, rear ramp, three-light panel. Seats are random.
Seated players only turn their head (about 100 degrees each way), see teammates
with their name, pistol on the knees, knife sheathed. Voice chat stays on.

| Time before jump | Light  | Event                                               | Prompt    |
| ---------------- | ------ | --------------------------------------------------- | --------- |
| 30 s             | Red    | Seated, countdown                                   | none      |
| 20 s             | Red    | "Fumigène lancé", flare visible below               | none      |
| 15 s             | Orange | Stand up, night vision on, automatic walk into line | Se lever  |
| 5 s              | Green  | Ramp opens, first player runs and jumps             | Sauter    |
| 15 s after       | Green  | End of the 20 s window: the rest jump 1.5 s apart   | automatic |

- Line order is the order players press "Se lever". Late players stand up
  automatically at 5 s, at the back.
- Only the front player gets "Sauter"; the next one once the door is clear.
- The further back in line, the longer the run.

## Solo mode: combat helicopter

Player, pilot and jumpmaster, doors closed. About 20 s of flight, flare call,
jumpmaster says "C'est bon, tu peux sauter" and opens the door, night vision on,
"Sauter" prompt, automatic jump after 15 s.

## Fall and landing

- Star-shaped free fall for 5 s, parachute opens by itself.
- About 25 s under canopy, steerable within about 60 m of the flare.
- Night vision toggles with L after landing.
- The player lands with an assault rifle and a pistol. Wave 1 starts once the
  squad is down, and the crowd standing 12 to 45 m away becomes its first enemies.

## Skipping

Never skippable the first time. Afterwards, multiplayer needs every player to
vote and to have seen it. Restarting after a death does not replay it; abandoning
and starting a new game does.
