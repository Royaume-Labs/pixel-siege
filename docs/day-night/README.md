# Day and night

The kingdom goes through a whole day and night in `DAY_SECONDS` (600 s of play),
starting at 23:00: a run is reached by night, as the briefing says. The sky is
`src/game/world/environment/atmosphere.ts`, a pure function of the time of the
run; `src/game/render/sky-view.ts` draws it and drives the two lights of the
scene and the fog from it.

## The pictures

The same place, the Place du Lion where the seed `DAYNIGHT` lands the squad, in
third person, no wave started, at four hours held with `?hour=`. `before-` is
the sky until the cycle was made readable, `after-` the sky since.

|      | Before                                   | After                                  |
| ---- | ---------------------------------------- | -------------------------------------- |
| 0 h  | ![before, midnight](before-midnight.jpg) | ![after, midnight](after-midnight.jpg) |
| 6 h  | ![before, dawn](before-dawn.jpg)         | ![after, dawn](after-dawn.jpg)         |
| 12 h | ![before, noon](before-noon.jpg)         | ![after, noon](after-noon.jpg)         |
| 18 h | ![before, dusk](before-dusk.jpg)         | ![after, dusk](after-dusk.jpg)         |

Before, the sky alone followed the hour. The light that comes from it, the one
that lights the ground and the walls, stayed the same pink by night as by day
(1.8 then 2.4), and three fifths of the day sky were the taken kingdom's own
dark red: the town looked the same at midnight as at noon, and no shadow
showed. Since, the night keeps 45 % of that light in the moon's blue, the day
keeps the sky of its hour, and the exposure follows (1.35 by night, 1 by day)
so the shadows of the day show.

## Timing

|            | Hour  | Minute of the run |
| ---------- | ----- | ----------------- |
| The jump   | 23:00 | 0:00              |
| Sky paling | 4:40  | 2:22              |
| Sunrise    | 6:00  | 2:55              |
| Noon       | 12:00 | 5:25              |
| Sunset     | 18:00 | 7:55              |
| Midnight   | 0:00  | 10:00             |

The clock only runs while the run does: a pause stops it and, alone, so do the
vote of a mod and the stations; in a session the others play on. A frame counts
for 50 ms at most, so under 20 fps a day lasts more than ten minutes. The
arrival by air takes from 75 s (jumping at the green light) to 90 s (waiting for
the automatic jump), which leaves under a minute of night on the ground before
the sky pales.
