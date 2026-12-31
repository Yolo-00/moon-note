import { parseDate } from '@internationalized/date'
import { isKind, isLive, listOf, type Item, type Items, type Live } from '../records/types'
import { DEFAULT_PERIOD_DAYS } from './cycles'

export interface Counts {
  added: number
  updated: number
  deleted: number
}

export interface Overlap {
  local: { start: string; end: string | null }
  incoming: { start: string; end: string | null }
  merged: { start: string; end: string | null }
}

export interface MergeResult extends Counts {
  items: Map<string, Item>
  overlaps: Overlap[]
}

/** 没结束的经期最多当作持续这么久，再往后的另一次不算重叠 */
const OPEN_DAYS = 10

/** 键按字母排好，两边比较的结果才一样 */
const stable = (value: unknown): string =>
  JSON.stringify(value, (_, v: unknown) =>
    typeof v === 'object' && v !== null && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1)))
      : v,
  )

export const sameItem = (a: Item, b: Item) => stable(a) === stable(b)

/** 同一条记录留哪一份：较新的；一样新时已删除的优先，再按内容排序取固定的一份 */
export function newer(a: Item, b: Item): Item {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? a : b
  if (isLive(a) !== isLive(b)) return isLive(a) ? b : a
  return stable(a) <= stable(b) ? a : b
}

/** 算不算用户的记录：症状名、暂停和设置不计入条数 */
export const isUserRecord = (item: Item) =>
  item.kind !== 'symptomDef' && item.kind !== 'pause' && item.kind !== 'setting'

export function countChanges(before: Items, after: Items): Counts {
  const counts = { added: 0, updated: 0, deleted: 0 }
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const a = before.get(id)
    const b = after.get(id)
    if (!isUserRecord(a ?? (b as Item))) continue
    if (!isLive(a)) counts.added += isLive(b) ? 1 : 0
    else if (!isLive(b)) counts.deleted += 1
    else if (!sameItem(a, b)) counts.updated += 1
  }
  return counts
}

const reach = (p: Live<'period'>) =>
  p.end ??
  parseDate(p.start)
    .add({ days: OPEN_DAYS - 1 })
    .toString()

function joinPeriods(a: Live<'period'>, b: Live<'period'>, now: number): Live<'period'> {
  const [keep, other] = a.id < b.id ? [a, b] : [b, a]
  const end = a.end !== null && b.end !== null ? (a.end > b.end ? a.end : b.end) : (a.end ?? b.end)
  const from = [a, b].find((p) => p.end === end)
  return {
    ...keep,
    createdAt: Math.min(keep.createdAt, other.createdAt),
    updatedAt: now,
    start: a.start < b.start ? a.start : b.start,
    end,
    endEstimated: from?.endEstimated ?? false,
    excluded: a.excluded || b.excluded,
  }
}

/** 合并后日期重叠的经期合成一次；返回说明，导入前给用户看 */
function resolveOverlaps(items: Map<string, Item>, local: Items, now: number): Overlap[] {
  const overlaps: Overlap[] = []
  const sorted = listOf(items, 'period').sort((a, b) =>
    a.start === b.start ? (a.id < b.id ? -1 : 1) : a.start < b.start ? -1 : 1,
  )
  let current = sorted.shift()
  for (const next of sorted) {
    if (!current) break
    if (next.start <= reach(current)) {
      const joined = joinPeriods(current, next, now)
      const [mine, theirs] = isKind(local.get(current.id), 'period')
        ? [current, next]
        : [next, current]
      overlaps.push({ local: mine, incoming: theirs, merged: joined })
      const gone = joined.id === current.id ? next : current
      items.set(gone.id, {
        id: gone.id,
        kind: 'period',
        createdAt: gone.createdAt,
        updatedAt: now,
        deletedAt: now,
      })
      items.set(joined.id, joined)
      current = joined
      continue
    }
    if (current.end === null) {
      // 后面已经有新的一次，前面这次一定结束了，只是没记
      const end = parseDate(current.start)
        .add({ days: DEFAULT_PERIOD_DAYS - 1 })
        .toString()
      items.set(current.id, { ...current, end, endEstimated: true, updatedAt: now })
    }
    current = next
  }
  return overlaps
}

/** 合并两边的内容，规则见 docs/04-data.md */
export function mergeItems(local: Items, incoming: readonly Item[], now: number): MergeResult {
  const items = new Map(local)
  for (const item of incoming) {
    const mine = items.get(item.id)
    items.set(item.id, mine ? newer(mine, item) : item)
  }
  const overlaps = resolveOverlaps(items, local, now)
  return { items, overlaps, ...countChanges(local, items) }
}
