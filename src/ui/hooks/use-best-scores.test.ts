// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest'
import { parseBestScores, saveBestScore } from './use-best-scores.ts'

const stored = () =>
  parseBestScores(
    window.localStorage.getItem('pixel-siege:best-scores') ?? '[]',
  )

describe('best scores', () => {
  afterEach(() => window.localStorage.clear())

  it('keeps only the best score of each difficulty', () => {
    saveBestScore('normal', 100)
    saveBestScore('normal', 50)
    saveBestScore('hard', 10)
    saveBestScore('normal', 200)

    expect(stored()).toEqual([
      { difficulty: 'hard', score: 10 },
      { difficulty: 'normal', score: 200 },
    ])
  })

  it('ignores damaged storage', () => {
    expect(parseBestScores('{')).toEqual([])
    expect(parseBestScores('{"a":1}')).toEqual([])
    expect(parseBestScores('[null,{"difficulty":"normal"}]')).toEqual([])
  })
})
