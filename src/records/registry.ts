import { isInt, isLocalDate, isObject, isText } from '../lib/validate'
import type { EntryKind, SymptomNames } from './define'
import { ENTRY_IDS } from './form'
import mood from './mood'
import note from './note'
import period from './period'
import sex from './sex'
import symptom from './symptom'
import temp from './temp'
import test from './test'
import {
  MAX_SYMPTOM_NAME,
  type EntryId,
  type FieldsOf,
  type Item,
  type Kind,
  type Live,
} from './types'
import weight from './weight'

/** 添加记录里的八种类型 */
export const entries: { readonly [K in EntryId]: EntryKind<K> } = {
  period,
  sex,
  symptom,
  mood,
  note,
  weight,
  temp,
  test,
}

export const entryList: readonly EntryKind<EntryId>[] = ENTRY_IDS.map(
  (id) => entries[id] as unknown as EntryKind<EntryId>, // 每种的字段不同，放进一个列表只用公共部分
)

export const isEntry = (item: Live): item is Live<EntryId> => item.kind in entries

export const describe = (record: Live<EntryId>, names: SymptomNames) =>
  (entries[record.kind] as unknown as EntryKind<EntryId>).describe(record, names)

export const wordsOf = (record: Live<EntryId>, names: SymptomNames) =>
  (entries[record.kind] as unknown as EntryKind<EntryId>).words(record, names)

export const PAUSE_REASONS = [
  { id: 'pregnancy', name: '怀孕', label: '怀孕' },
  { id: 'nursing', name: '哺乳', label: '哺乳期' },
  { id: 'hormone', name: '激素避孕', label: '激素避孕' },
  { id: 'other', name: '其他', label: '已暂停' },
] as const

type Parsers = { [K in Kind]: (raw: Record<string, unknown>) => FieldsOf[K] | undefined }

const parsers: Parsers = {
  period: period.parse,
  sex: sex.parse,
  symptom: symptom.parse,
  mood: mood.parse,
  note: note.parse,
  weight: weight.parse,
  temp: temp.parse,
  test: test.parse,
  flow: ({ date, flow, pain }) =>
    isLocalDate(date) &&
    (flow === null || isInt(flow, 1, 3)) &&
    (pain === null || isInt(pain, 0, 3))
      ? { date, flow, pain }
      : undefined,
  symptomDef: ({ name, hidden }) =>
    isText(name, MAX_SYMPTOM_NAME) && name.trim() !== '' && typeof hidden === 'boolean'
      ? { name, hidden }
      : undefined,
  pause: ({ start, end, reason }) =>
    isLocalDate(start) &&
    (end === null || (isLocalDate(end) && end >= start)) &&
    PAUSE_REASONS.some((r) => r.id === reason)
      ? { start, end, reason: String(reason) }
      : undefined,
  setting: (raw) => ('value' in raw ? { value: raw.value } : undefined),
}

const isKindName = (v: unknown): v is Kind => typeof v === 'string' && Object.hasOwn(parsers, v)
const isStamp = (v: unknown): v is number => isInt(v, 0, Number.MAX_SAFE_INTEGER)

/** 每天一条的类型，编号由日期决定，两台设备合并时才只留一份 */
const fixedId = (kind: Kind, fields: object) => {
  if (kind === 'flow' && 'date' in fields) return `flow:${String(fields.date)}`
  if (kind === 'temp' && 'at' in fields) return `temp:${String(fields.at).slice(0, 10)}`
  return undefined
}

/** 校验一条外部数据；有一项不对就返回 undefined */
export function parseItem(raw: unknown): Item | undefined {
  if (!isObject(raw)) return undefined
  const { id, kind, createdAt, updatedAt, deletedAt } = raw
  if (!isText(id, 80) || id === '' || !isKindName(kind)) return undefined
  if (!isStamp(createdAt) || !isStamp(updatedAt)) return undefined
  if (kind === 'setting' && !id.startsWith('setting:')) return undefined
  const stamp = { id, createdAt, updatedAt }
  if (deletedAt !== undefined) return isStamp(deletedAt) ? { ...stamp, kind, deletedAt } : undefined
  const fields = parsers[kind](raw)
  if (!fields) return undefined
  const expected = fixedId(kind, fields)
  if (expected !== undefined && expected !== id) return undefined
  return { ...stamp, kind, ...fields } as Live // kind 和 fields 来自同一个校验函数，必然配对
}
