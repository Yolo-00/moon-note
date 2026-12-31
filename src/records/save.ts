import { parseDate, type CalendarDate } from '@internationalized/date'
import { periodAt, toPeriods } from '../lib/cycles'
import { rangeText } from '../lib/dates'
import { emptyForm, type EntryForm } from './form'
import { entries } from './registry'
import {
  isKind,
  listOf,
  type Dead,
  type EntryId,
  type Item,
  type Items,
  type Kind,
  type Live,
} from './types'

export interface Clash {
  id: string
  start: string
  end: string | null
}

export type SaveResult =
  { ok: true; changes: Item[] } | { ok: false; message: string; clash?: Clash }

export const newId = () => crypto.randomUUID()

export const tombstone = (item: Item, now: number): Dead => ({
  id: item.id,
  kind: item.kind,
  createdAt: item.createdAt,
  updatedAt: now,
  deletedAt: now,
})

const problem = (message: string, clash?: Clash): SaveResult => ({
  ok: false,
  message,
  ...(clash ? { clash } : {}),
})

/** 比原来的修改时间至少晚 1 毫秒，设备时间被调回去时也不会输给旧的 */
const stampAfter = (old: Item | undefined, now: number) =>
  old ? Math.max(now, old.updatedAt + 1) : now

/** 和已有经期比：重叠，或前一次还没结束 */
export function findClash(
  items: Items,
  id: string | null,
  start: string,
  end: string | null,
  today: string,
): Clash | undefined {
  return listOf(items, 'period').find((p) => {
    if (p.id === id) return false
    const theirEnd = p.end ?? (p.start > today ? p.start : today)
    const ourEnd = end ?? (start > today ? start : today)
    return start <= theirEnd && p.start <= ourEnd
  })
}

const clashText = ({ start, end }: Clash) =>
  end === null
    ? `${rangeText(start, null)}。先记下那一次的结束日，再开始新的。`
    : `和 ${rangeText(start, end)} 的经期重叠了。可以改这次的日期，或者直接修改那一次。`

function savePeriod(form: EntryForm, items: Items, now: number, today: string): SaveResult {
  const fields = entries.period.read(form)
  if (typeof fields === 'string') return problem(fields)
  if (fields.start > today || (fields.end !== null && fields.end > today)) {
    return problem('不能记未来的日子。')
  }
  const clash = findClash(items, form.id, fields.start, fields.end, today)
  if (clash) return problem(clashText(clash), clash)
  const old = form.id === null ? undefined : items.get(form.id)
  const mine = isKind(old, 'period') ? old : undefined
  const id = form.id ?? newId()
  const changes: Item[] = [
    {
      id,
      kind: 'period',
      createdAt: old?.createdAt ?? now,
      updatedAt: stampAfter(old, now),
      ...fields,
      excluded: mine?.excluded ?? false,
    },
  ]
  const last = fields.end ?? today
  // 改短了以后，落在外面的经量就不属于这次了
  if (form.flowDate >= fields.start && form.flowDate <= last) {
    const flow = flowChange(form, items, now)
    if (flow) changes.push(flow)
  }
  return { ok: true, changes }
}

function flowChange(form: EntryForm, items: Items, now: number): Item | undefined {
  const { flowDate: date, flow, pain } = form
  const id = `flow:${date}`
  const old = items.get(id)
  if (flow === null && pain === null) {
    return isKind(old, 'flow') ? tombstone(old, stampAfter(old, now)) : undefined
  }
  if (isKind(old, 'flow') && old.flow === flow && old.pain === pain) return undefined
  return {
    id,
    kind: 'flow',
    createdAt: old?.createdAt ?? now,
    updatedAt: stampAfter(old, now),
    date,
    flow,
    pain,
  }
}

/** 填的内容转成要写入的记录；不改动传入的数据 */
export function buildSave(
  form: EntryForm,
  items: Items,
  now: number,
  localNow: string,
): SaveResult {
  if (form.type === 'period') return savePeriod(form, items, now, localNow.slice(0, 10))
  if (form.at > localNow) return problem('不能记未来的时间。')
  const fields = entries[form.type].read(form)
  if (typeof fields === 'string') return problem(fields)
  const changes: Item[] = []
  const old = form.id === null ? undefined : items.get(form.id)
  let id = form.id ?? newId()
  if (form.type === 'temp') {
    // 体温一天一条：编号跟着日期走，改了日期就等于换了一条
    id = `temp:${form.at.slice(0, 10)}`
    if (old && old.id !== id) changes.push(tombstone(old, stampAfter(old, now)))
  }
  const existing = items.get(id)
  changes.push({
    id,
    kind: form.type,
    createdAt: old?.createdAt ?? existing?.createdAt ?? now,
    updatedAt: stampAfter(existing, now),
    ...fields,
  } as Live) // kind 和 fields 来自同一种类型，必然配对
  return { ok: true, changes }
}

/** 删除一条；删经期时，那几天的经量和痛经一起删 */
export function buildDelete(id: string, items: Items, now: number, today: string): Item[] {
  const item = items.get(id)
  if (!item) return []
  const gone = [item]
  if (isKind(item, 'period')) {
    const last = item.end ?? today
    gone.push(...listOf(items, 'flow').filter((f) => f.date >= item.start && f.date <= last))
  }
  return gone.map((old) => tombstone(old, stampAfter(old, now)))
}

/** 撤销：换回原来的内容，但修改时间要更新，合并时才不会被刚才那次盖掉 */
export function buildUndo(
  changes: readonly Item[],
  before: ReadonlyMap<string, Item | undefined>,
  now: number,
): Item[] {
  return changes.map((change) => {
    const old = before.get(change.id)
    const updatedAt = stampAfter(change, now)
    return old ? { ...old, updatedAt } : tombstone(change, updatedAt)
  })
}

/** 打开表单：某一天的某种类型。经期那天已有记录时，接着改那一次 */
export function openForm(type: EntryId, at: string, items: Items, today: CalendarDate): EntryForm {
  const form = emptyForm(type, at)
  if (type === 'temp') {
    const saved = items.get(`temp:${at.slice(0, 10)}`)
    return isKind(saved, 'temp') ? { ...form, ...entries.temp.fill(saved), id: saved.id } : form
  }
  if (type !== 'period') return form
  const day = parseDate(at.slice(0, 10))
  const periods = toPeriods(listOf(items, 'period'))
  // 有一次还没结束时，多半是来记结束或当天经量的
  const target = periodAt(periods, day, today)
  return withFlow(target ? editForm(target.id, items, at) : form, items)
}

/** 把当天的经量、痛经带进表单 */
export function withFlow(form: EntryForm, items: Items): EntryForm {
  const saved = items.get(`flow:${form.flowDate}`)
  const flow = isKind(saved, 'flow') ? saved : undefined
  return { ...form, flow: flow?.flow ?? null, pain: flow?.pain ?? null }
}

const FILL: { [K in Kind]?: unknown } = entries

/** 打开已有的一条；at 决定经量记在哪一天 */
export function editForm(id: string, items: Items, at: string): EntryForm {
  const item = items.get(id)
  const kind = item && item.kind in FILL ? (item.kind as EntryId) : 'note' // 上一行确认过在登记表里
  const form = { ...emptyForm(kind, at), id }
  if (!item || !isKind(item, kind)) return form
  const fill = entries[kind].fill as (record: typeof item) => Partial<EntryForm> // 同一种类型
  const filled = { ...form, ...fill(item) }
  if (kind !== 'period') return filled
  const { start, end } = filled
  const day = at.slice(0, 10)
  const flowDate = day < start ? start : end !== null && day > end ? end : day
  return withFlow({ ...filled, flowDate }, items)
}
