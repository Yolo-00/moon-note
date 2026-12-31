import {
  isDecimal,
  isIdList,
  isInt,
  isLocalDate,
  isLocalDateTime,
  isObject,
  isText,
} from '../lib/validate'
import { MAX_NOTE, MAX_TEXT, type EntryId } from './types'

/** 填写中的内容。八种类型共用一份，换类型时填过的时间和备注还在 */
export interface EntryForm {
  type: EntryId
  /** 正在修改的记录；新增时为 null */
  id: string | null
  at: string
  note: string
  start: string
  end: string | null
  endEstimated: boolean
  /** 经量和痛经记在哪一天 */
  flowDate: string
  flow: number | null
  pain: number | null
  protection: string[]
  tags: string[]
  discharge: number | null
  mood: number | null
  text: string
  /** 体重和体温按输入的原样保存，保存记录时才转成数字 */
  number: string
  result: number | null
}

export interface Draft {
  form: EntryForm
  savedAt: number
}

export const ENTRY_IDS: readonly EntryId[] = [
  'period',
  'sex',
  'symptom',
  'mood',
  'note',
  'weight',
  'temp',
  'test',
]

export const emptyForm = (type: EntryId, at: string): EntryForm => ({
  type,
  id: null,
  at,
  note: '',
  start: at.slice(0, 10),
  end: null,
  endEstimated: false,
  flowDate: at.slice(0, 10),
  flow: null,
  pain: null,
  protection: [],
  tags: [],
  discharge: null,
  mood: null,
  text: '',
  number: '',
  result: null,
})

const intOrNull = (v: unknown, min: number, max: number) => v === null || isInt(v, min, max)

const isForm = (v: unknown): v is EntryForm =>
  isObject(v) &&
  ENTRY_IDS.some((id) => id === v.type) &&
  (v.id === null || isText(v.id, 80)) &&
  isLocalDateTime(v.at) &&
  isText(v.note, MAX_NOTE) &&
  isLocalDate(v.start) &&
  (v.end === null || isLocalDate(v.end)) &&
  typeof v.endEstimated === 'boolean' &&
  isLocalDate(v.flowDate) &&
  intOrNull(v.flow, 1, 3) &&
  intOrNull(v.pain, 0, 3) &&
  isIdList(v.protection, 10) &&
  isIdList(v.tags, 200) &&
  intOrNull(v.discharge, 0, 4) &&
  intOrNull(v.mood, 1, 5) &&
  isText(v.text, MAX_TEXT) &&
  isText(v.number, 10) &&
  intOrNull(v.result, 0, 3)

/** 草稿会随备份导入，所以和记录一样要校验，只取认识的字段 */
export function parseDraft(raw: unknown): Draft | undefined {
  if (!isObject(raw) || !isForm(raw.form)) return undefined
  if (!isInt(raw.savedAt, 0, Number.MAX_SAFE_INTEGER)) return undefined
  const f = raw.form
  const base = emptyForm(f.type, f.at)
  const form = Object.fromEntries(Object.keys(base).map((key) => [key, f[key as keyof EntryForm]]))
  return isForm(form) ? { form, savedAt: raw.savedAt } : undefined
}

/** 输入的数字；不是数字或位数太多时返回 null */
export function parseNumber(text: string, min: number, max: number, digits: number) {
  const value = /^\d+([.。]\d+)?$/.test(text.trim()) ? Number(text.trim().replace('。', '.')) : NaN
  return isDecimal(value, min, max, digits) ? value : null
}
