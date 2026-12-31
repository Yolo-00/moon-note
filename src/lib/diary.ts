import type { CalendarDate } from '@internationalized/date'
import { describe, isEntry, PAUSE_REASONS } from '../records/registry'
import { PRESET_SYMPTOMS } from '../records/symptom'
import { FLOW, PAIN } from '../records/period'
import { POSITIVE_FROM } from '../records/test'
import { isKind, isLive, listOf, type EntryId, type Items, type Live } from '../records/types'
import { buildCycleView, emptyView, type CycleView, type Lines } from './cycle-view'
import {
  cyclesOf,
  forecastOf,
  marksOf,
  periodAt,
  toPauses,
  toPeriods,
  type Cycle,
  type DayMark,
  type Forecast,
  type PauseSpan,
  type PeriodSpan,
} from './cycles'
import { dateText, dayOf, timeOf } from './dates'

export interface SymptomInfo {
  id: string
  name: string
  hidden: boolean
  custom: boolean
}

export interface Row {
  key: string
  type: EntryId
  title: string
  detail: string
  /** 发生时间；经期没有时间 */
  at: string | null
  recordId: string
}

/** 由全部记录算出来的内容，各页面共用。不另外保存，改了记录就重新算 */
export interface Diary {
  items: Items
  today: CalendarDate
  periods: PeriodSpan[]
  pauses: PauseSpan[]
  cycles: Cycle[]
  forecast: Forecast
  marks: Map<string, DayMark>
  view: CycleView
  symptoms: SymptomInfo[]
  symptomName: (id: string) => string
  /** 有小圆点的日子 */
  dots: Set<string>
  positives: Set<string>
}

export function symptomsOf(items: Items): SymptomInfo[] {
  const presets = PRESET_SYMPTOMS.map(({ id, name }) => {
    const saved = items.get(id)
    return { id, name, hidden: isKind(saved, 'symptomDef') && saved.hidden, custom: false }
  })
  const custom = listOf(items, 'symptomDef')
    .filter((def) => !def.id.startsWith('preset:'))
    .sort((a, b) => a.createdAt - b.createdAt)
    .map(({ id, name, hidden }) => ({ id, name, hidden, custom: true }))
  return [...presets, ...custom]
}

const reasonLabel = (reason: string) => PAUSE_REASONS.find((r) => r.id === reason)?.label ?? ''

function pausedLines({ status, pause }: Forecast): Lines | undefined {
  if (status === 'waiting') {
    return { above: '预测已恢复', value: '等下一次经期', below: '记录下一次经期后开始预测' }
  }
  if (!pause) return undefined
  return {
    above: `${reasonLabel(pause.reason)}，${dateText(pause.start)}起`,
    value: '预测已暂停',
    below: '记录照常保存',
  }
}

const EMPTY: Lines = {
  above: '欢迎使用',
  value: '还没有记录',
  below: '记下第一次经期，就能开始预测',
}

function viewOf(forecast: Forecast, today: CalendarDate): CycleView {
  const paused = pausedLines(forecast)
  const { last, cycleLength, periodLength } = forecast
  if (!last) return emptyView(paused ?? EMPTY)
  return buildCycleView({
    today,
    start: last.start,
    end: last.end,
    cycleLength,
    periodLength,
    ...(paused ? { paused } : {}),
  })
}

export function buildDiary(items: Items, today: CalendarDate): Diary {
  const periods = toPeriods(listOf(items, 'period'))
  const pauses = toPauses(listOf(items, 'pause'))
  const cycles = cyclesOf(periods, pauses)
  const forecast = forecastOf(periods, pauses, today)
  const symptoms = symptomsOf(items)
  const names = new Map(symptoms.map((s) => [s.id, s.name]))
  const dots = new Set<string>()
  const positives = new Set<string>()
  for (const item of items.values()) {
    if (!isLive(item)) continue
    if ('at' in item) dots.add(dayOf(item.at))
    if (item.kind === 'test' && item.result >= POSITIVE_FROM) positives.add(dayOf(item.at))
  }
  return {
    items,
    today,
    periods,
    pauses,
    cycles,
    forecast,
    marks: marksOf(periods, cycles, forecast, today),
    view: viewOf(forecast, today),
    symptoms,
    symptomName: (id) => names.get(id) ?? '已删除的症状',
    dots,
    positives,
  }
}

/** 全部记录，新的在上。经期按开始日排在当天最后 */
export function allRows(diary: Diary, hidden: readonly EntryId[] = []): Row[] {
  const records = [...diary.items.values()].filter(
    (item): item is Live<EntryId> => isLive(item) && isEntry(item) && !hidden.includes(item.kind),
  )
  return records.map((record) => toRow(record, diary)).sort(byTimeDesc)
}

export const rowDay = (row: Row, diary: Diary) => {
  const record = diary.items.get(row.recordId)
  return row.at ? dayOf(row.at) : isKind(record, 'period') ? record.start : ''
}

function toRow(record: Live<EntryId>, diary: Diary): Row {
  const { title, detail } = describe(record, diary.symptomName)
  const at = record.kind === 'period' ? null : record.at
  return { key: record.id, type: record.kind, title, detail, at, recordId: record.id }
}

const sortKey = (row: Row) => row.at ?? ''
const byTimeDesc = (a: Row, b: Row) => (sortKey(a) < sortKey(b) ? 1 : -1)

export const flowText = (flow: Live<'flow'> | undefined) =>
  [
    flow?.flow ? `经量${FLOW[flow.flow - 1] ?? ''}` : '',
    flow && flow.pain !== null
      ? flow.pain === 0
        ? '不痛'
        : `${PAIN[flow.pain] ?? ''}${flow.pain === 3 ? '' : '痛经'}`
      : '',
  ]
    .filter(Boolean)
    .join('，')

/** 某一天的记录：当天在经期里时，最后一行写第几天和经量 */
export function rowsOn(diary: Diary, day: CalendarDate, hidden: readonly EntryId[]): Row[] {
  const iso = day.toString()
  const rows = allRowsOn(diary, iso, hidden)
  const period = periodAt(diary.periods, day, diary.today)
  if (period && day.compare(diary.today) <= 0) {
    const flow = diary.items.get(`flow:${iso}`)
    rows.push({
      key: period.id,
      type: 'period',
      title: `经期第 ${day.compare(period.start) + 1} 天`,
      detail: flowText(isKind(flow, 'flow') ? flow : undefined) || '还没有记经量',
      at: null,
      recordId: period.id,
    })
  }
  return rows
}

const allRowsOn = (diary: Diary, iso: string, hidden: readonly EntryId[]) =>
  [...diary.items.values()]
    .filter(
      (item): item is Live<Exclude<EntryId, 'period'>> =>
        isLive(item) &&
        isEntry(item) &&
        item.kind !== 'period' &&
        !hidden.includes(item.kind) &&
        dayOf(item.at) === iso,
    )
    .map((record) => toRow(record, diary))
    .sort(byTimeDesc)

export const rowTime = (row: Row) => (row.at ? timeOf(row.at) : '')
