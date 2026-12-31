import { parseDate } from '@internationalized/date'
import { tombstone } from '../records/save'
import { isKind, type Item, type Items } from '../records/types'

const later = (old: Item, now: number) => Math.max(now, old.updatedAt + 1)

/** 恢复预测：从今天起不再暂停。今天才开始的暂停就当没有过 */
export function endPause(id: string, items: Items, now: number, today: string): Item[] {
  const pause = items.get(id)
  if (!isKind(pause, 'pause')) return []
  const updatedAt = later(pause, now)
  if (pause.start >= today) return [tombstone(pause, updatedAt)]
  const end = parseDate(today).subtract({ days: 1 }).toString()
  return [{ ...pause, end, updatedAt }]
}

export function removePause(id: string, items: Items, now: number): Item[] {
  const pause = items.get(id)
  return pause ? [tombstone(pause, later(pause, now))] : []
}
