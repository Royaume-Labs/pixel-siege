/*
 * What this browser keeps of the progression of its player: erased at their
 * demand, and by nothing else. The server keeps the standing, what it opens
 * and what was bought: none of that is touched here.
 */

import { forgetBestiary } from "@/engine/server/use-bestiary"
import { forgetBestScores } from "@/engine/server/use-best-scores"
import { forgetChapterProgress } from "@/engine/server/use-chapter-progress"
import { forgetLevels } from "@/engine/server/notices"
import { forgetWeaponKills } from "@/engine/server/use-weapon-kills"

/** Erases the progression this browser remembers: the zombies met, the kills, the scores, the way of the chapter and the levels passed. */
export const forgetProgression = () => {
  forgetBestiary()
  forgetWeaponKills()
  forgetBestScores()
  forgetChapterProgress()
  forgetLevels()
}
