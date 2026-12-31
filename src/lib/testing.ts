import type { FieldsOf, Item, Items, Kind, Live } from '../records/types'

/** 测试用：造一条记录，编号和时间可以指定 */
export const make = <K extends Kind>(
  kind: K,
  id: string,
  fields: FieldsOf[K],
  updatedAt = 1000,
  createdAt = 1000,
): Live<K> => ({ id, kind, createdAt, updatedAt, ...fields }) as unknown as Live<K> // 泛型下 TS 无法确认字段配对

export const period = (
  start: string,
  end: string | null,
  extra: Partial<FieldsOf['period']> = {},
) => make('period', `p-${start}`, { start, end, endEstimated: false, excluded: false, ...extra })

export const itemsOf = (...list: Item[]): Items => new Map(list.map((item) => [item.id, item]))

/** PRD 里的例子：周期 29、28、27、30、28、28 */
export const prdPeriods = () => [
  period('2026-06-17', '2026-06-21'),
  period('2026-07-16', '2026-07-20'),
  period('2026-08-13', '2026-08-18'),
  period('2026-09-09', '2026-09-13'),
  period('2026-10-09', '2026-10-13'),
  period('2026-11-06', '2026-11-10'),
  period('2026-12-04', '2026-12-08'),
]
