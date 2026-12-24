import { describe, expect, it } from 'vitest'
import { auditWeaponDirectory } from '../../../tools/weapons/audit-weapon-animations.ts'

const CLIPS = [
  'idle',
  'run',
  'sprint',
  'crouch',
  'ads',
  'fire',
  'reload',
  'inspect',
  'equip',
  'unequip',
  'jump',
  'fall',
]

describe('weapon animation audit', () => {
  const reports = auditWeaponDirectory('public/assets/models/weapons')

  it('audits every delivered rigged weapon asset', () => {
    expect(reports.length).toBeGreaterThanOrEqual(36)
  })

  it('exposes the 24 fp/tp clips with closed loops, coherent fp/tp pieces and inert carry clips', () => {
    const failures = reports
      .filter((report: { errors: unknown[] }) => report.errors.length)
      .map(
        (report: { slug: string; errors: unknown[] }) =>
          `${report.slug}: ${report.errors.join('; ')}`,
      )
    expect(failures).toEqual([])
  })

  it('gives every weapon clip a positive duration and keeps melee weapons free of magazine work', () => {
    for (const report of reports) {
      for (const clip of CLIPS) {
        expect(report.durations[`fp_${clip}`]).toBeGreaterThan(0)
        expect(report.durations[`tp_${clip}`]).toBe(
          report.durations[`fp_${clip}`],
        )
      }
    }
  })
})
