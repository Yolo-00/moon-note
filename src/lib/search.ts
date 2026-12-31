import { wordsOf } from '../records/registry'
import type { EntryId, Live } from '../records/types'
import { allRows, rowDay, type Diary, type Row } from './diary'

export interface Query {
  text: string
  /** 空的表示全部 */
  types: EntryId[]
  from: string | null
  to: string | null
}

export const emptyQuery: Query = { text: '', types: [], from: null, to: null }

export interface MonthGroup {
  /** 2026-12 */
  month: string
  rows: Row[]
}

/** 关键词按普通文字匹配，不当成正则；英文不分大小写 */
export function search(diary: Diary, query: Query, hidden: readonly EntryId[]): MonthGroup[] {
  const text = query.text.trim().toLowerCase()
  const rows = allRows(diary, hidden)
    .map((row) => ({ row, day: rowDay(row, diary) }))
    .filter(({ row, day }) => {
      if (query.types.length > 0 && !query.types.includes(row.type)) return false
      if (query.from !== null && day < query.from) return false
      if (query.to !== null && day > query.to) return false
      if (text === '') return true
      const record = diary.items.get(row.recordId) as Live<EntryId> // 刚从这里面列出来的
      return wordsOf(record, diary.symptomName).some((w) => w.toLowerCase().includes(text))
    })
    .sort((a, b) => (a.day === b.day ? 0 : a.day < b.day ? 1 : -1))
  const groups: MonthGroup[] = []
  for (const { row, day } of rows) {
    const month = day.slice(0, 7)
    const group = groups.at(-1)
    if (group?.month === month) group.rows.push(row)
    else groups.push({ month, rows: [row] })
  }
  return groups
}
