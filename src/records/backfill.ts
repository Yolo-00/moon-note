import { parseDate } from '@internationalized/date'
import { DEFAULT_PERIOD_DAYS } from '../lib/cycles'
import { emptyForm } from './form'
import { buildSave, type SaveResult } from './save'
import type { Items } from './types'

/** 补录的一行 */
export interface BackfillRow {
  start: string | null
  /** null 表示还没结束 */
  end: string | null
  /** 记不清哪天结束，end 不用看 */
  forgot: boolean
}

/** 记不清结束日时按 5 天算，但不能超过今天 */
export function estimatedEnd(start: string, today: string) {
  const end = parseDate(start)
    .add({ days: DEFAULT_PERIOD_DAYS - 1 })
    .toString()
  return end > today ? today : end
}

/** 一次补录几次经期；有一行不对就都不存 */
export function buildBackfill(
  rows: readonly BackfillRow[],
  items: Items,
  now: number,
  localNow: string,
): SaveResult {
  const next = new Map(items)
  const changes = []
  for (const { start, end, forgot } of rows) {
    if (start === null) continue
    const result = buildSave(
      {
        ...emptyForm('period', `${start}T00:00`),
        end: forgot ? estimatedEnd(start, localNow.slice(0, 10)) : end,
        endEstimated: forgot,
      },
      next,
      now,
      localNow,
    )
    if (!result.ok) return result
    for (const item of result.changes) next.set(item.id, item)
    changes.push(...result.changes)
  }
  return { ok: true, changes }
}
