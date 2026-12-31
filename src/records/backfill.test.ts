import { describe, expect, it } from 'vitest'
import { buildBackfill, estimatedEnd } from './backfill'

const NOW = '2026-12-10T09:00'

describe('补录经期', () => {
  it('记不清结束日按 5 天算，不超过今天', () => {
    expect(estimatedEnd('2026-11-06', '2026-12-10')).toBe('2026-11-10')
    expect(estimatedEnd('2026-12-08', '2026-12-10')).toBe('2026-12-10')
  })

  it('空行跳过，其余都存', () => {
    const result = buildBackfill(
      [
        { start: '2026-12-04', end: '2026-12-08', forgot: false },
        { start: '2026-11-06', end: null, forgot: true },
        { start: null, end: null, forgot: true },
      ],
      new Map(),
      1,
      NOW,
    )
    expect(result.ok && result.changes).toMatchObject([
      { start: '2026-12-04', end: '2026-12-08', endEstimated: false },
      { start: '2026-11-06', end: '2026-11-10', endEstimated: true },
    ])
  })

  it('几行之间重叠时说明是哪一次，都不存', () => {
    const result = buildBackfill(
      [
        { start: '2026-12-04', end: '2026-12-08', forgot: false },
        { start: '2026-12-07', end: null, forgot: true },
      ],
      new Map(),
      1,
      NOW,
    )
    expect(!result.ok && result.message).toContain('12月4日至8日')
  })
})
