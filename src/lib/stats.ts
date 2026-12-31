import { parseDate, type CalendarDate } from '@internationalized/date'
import type { Range } from '../settings/registry'
import { listOf } from '../records/types'
import { average, periodDays } from './cycles'
import { dayOf } from './dates'
import type { Diary } from './diary'

export interface Point {
  day: CalendarDate
  value: number
}

export interface TempSpan {
  from: CalendarDate
  to: CalendarDate
  points: Point[]
  /** 这段时间里经期的天数，从第 1 天算起；没有经期记录时为 0 */
  periodDays: number
}

/** 范围的第一天；全部时为 null */
export const rangeStart = (range: Range, today: CalendarDate) =>
  range === 'all' ? null : today.subtract({ months: Number(range) })

const within = (day: CalendarDate, from: CalendarDate | null) =>
  from === null || day.compare(from) >= 0

export function summaryOf(diary: Diary, range: Range) {
  const from = rangeStart(range, diary.today)
  const cycles = diary.cycles.filter((c) => within(c.start, from))
  const days = cycles.filter((c) => c.skip === null).map((c) => c.days)
  return {
    cycles,
    averageCycle: average(days),
    shortest: days.length > 0 ? Math.min(...days) : null,
    longest: days.length > 0 ? Math.max(...days) : null,
    averagePeriod: average(periodDays(diary.periods.filter((p) => within(p.start, from)))),
  }
}

const tempPoints = (diary: Diary): Point[] =>
  listOf(diary.items, 'temp')
    .map((t) => ({ day: parseDate(dayOf(t.at)), value: t.celsius }))
    .sort((a, b) => a.day.compare(b.day))

/** 体温按周期一段一段看；少于两天的不画。没有经期记录时按最近 30 天看 */
export function tempSpans(diary: Diary, range: Range): TempSpan[] {
  const from = rangeStart(range, diary.today)
  const points = tempPoints(diary).filter((p) => within(p.day, from))
  const spans = diary.periods.map((p, i) => {
    const next = diary.periods[i + 1]
    const end = p.end ?? diary.today
    return {
      from: p.start,
      to: next ? next.start.subtract({ days: 1 }) : diary.today,
      periodDays: end.compare(p.start) + 1,
    }
  })
  if (spans.length === 0) {
    spans.push({ from: diary.today.subtract({ days: 29 }), to: diary.today, periodDays: 0 })
  }
  return spans
    .map((span) => ({
      ...span,
      points: points.filter((p) => p.day.compare(span.from) >= 0 && p.day.compare(span.to) <= 0),
    }))
    .filter((span) => span.points.length >= 2)
}

export function weightPoints(diary: Diary, range: Range): Point[] {
  const from = rangeStart(range, diary.today)
  // 一天称了几次就取最后一次
  const byDay = new Map<string, { at: string; kg: number }>()
  for (const w of listOf(diary.items, 'weight')) {
    const old = byDay.get(dayOf(w.at))
    if (!old || old.at < w.at) byDay.set(dayOf(w.at), w)
  }
  return [...byDay.entries()]
    .map(([day, w]) => ({ day: parseDate(day), value: w.kg }))
    .filter((p) => within(p.day, from))
    .sort((a, b) => a.day.compare(b.day))
}

const MAX_MONTHS = 12

export interface MonthCount {
  month: CalendarDate
  count: number
}

/** 每月亲密次数；最多往前 12 个月 */
export function sexByMonth(diary: Diary, range: Range): MonthCount[] {
  const count = Math.min(MAX_MONTHS, range === 'all' ? MAX_MONTHS : Number(range))
  const first = diary.today.set({ day: 1 })
  const days = listOf(diary.items, 'sex').map((s) => s.at.slice(0, 7))
  return Array.from({ length: count }, (_, i) => {
    const month = first.subtract({ months: count - 1 - i })
    const key = month.toString().slice(0, 7)
    return { month, count: days.filter((d) => d === key).length }
  })
}

const MAX_SYMPTOMS = 10

export function symptomCounts(diary: Diary, from: CalendarDate | null, max = MAX_SYMPTOMS) {
  const counts = new Map<string, number>()
  for (const record of listOf(diary.items, 'symptom')) {
    if (!within(parseDate(dayOf(record.at)), from)) continue
    for (const tag of record.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1)
  }
  return [...counts]
    .map(([id, count]) => ({ id, name: diary.symptomName(id), count }))
    .sort((a, b) => b.count - a.count || (a.id < b.id ? -1 : 1))
    .slice(0, max)
}

/** 每次经期的痛经最重到哪一档 */
export function worstPain(diary: Diary, start: CalendarDate, end: CalendarDate): number | null {
  const pains = listOf(diary.items, 'flow')
    .filter((f) => f.date >= start.toString() && f.date <= end.toString())
    .flatMap((f) => (f.pain === null ? [] : [f.pain]))
  return pains.length > 0 ? Math.max(...pains) : null
}
