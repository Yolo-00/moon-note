/** 每种记录的内容字段，见 docs/04-data.md */
export interface FieldsOf {
  period: { start: string; end: string | null; endEstimated: boolean; excluded: boolean }
  flow: { date: string; flow: number | null; pain: number | null }
  sex: { at: string; protection: string[]; note: string }
  symptom: { at: string; tags: string[]; discharge: number | null; note: string }
  mood: { at: string; mood: number; note: string }
  note: { at: string; text: string }
  weight: { at: string; kg: number }
  temp: { at: string; celsius: number }
  test: { at: string; result: number }
  symptomDef: { name: string; hidden: boolean }
  pause: { start: string; end: string | null; reason: string }
  setting: { value: unknown }
}

export type Kind = keyof FieldsOf

/** 添加记录时能选的八种 */
export type EntryId = Exclude<Kind, 'flow' | 'symptomDef' | 'pause' | 'setting'>

export interface Stamp {
  id: string
  createdAt: number
  updatedAt: number
}

export type Live<K extends Kind = Kind> = {
  [P in K]: Stamp & { kind: P; deletedAt?: undefined } & FieldsOf[P]
}[K]

/** 已删除：内容字段全部清掉，只留标记 */
export type Dead = Stamp & { kind: Kind; deletedAt: number }

export type Item = Live | Dead
export type Items = ReadonlyMap<string, Item>

export const isLive = (item: Item | undefined): item is Live =>
  item !== undefined && item.deletedAt === undefined

export const isKind = <K extends Kind>(item: Item | undefined, kind: K): item is Item & Live<K> =>
  isLive(item) && item.kind === kind

export const listOf = <K extends Kind>(items: Items, kind: K): Live<K>[] =>
  [...items.values()].filter((item): item is Item & Live<K> => isKind(item, kind))

export const MAX_NOTE = 2000
export const MAX_TEXT = 10_000
export const MAX_SYMPTOM_NAME = 20
