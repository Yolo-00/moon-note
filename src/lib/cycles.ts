import { parseDate, type CalendarDate } from '@internationalized/date'
import type { Live } from '../records/types'
import {
  DEFAULT_CYCLE_DAYS,
  FERTILE_AFTER,
  FERTILE_BEFORE,
  LUTEAL_DAYS,
  type DayKind,
} from './cycle-view'

export interface PeriodSpan {
  id: string
  start: CalendarDate
  end: CalendarDate | null
  endEstimated: boolean
  excluded: boolean
}

export interface PauseSpan {
  id: string
  start: CalendarDate
  end: CalendarDate | null
  reason: string
}

/** 不计入平均的原因；gap 是间隔太短或太长，视为漏记 */
export type SkipReason = 'excluded' | 'gap' | 'paused'

export interface Cycle {
  /** 开始这个周期的那次经期 */
  periodId: string
  start: CalendarDate
  /** 下次开始的前一天 */
  last: CalendarDate
  days: number
  skip: SkipReason | null
}

export interface Forecast {
  /** waiting：暂停已经结束，但还没有新的经期 */
  status: 'none' | 'paused' | 'waiting' | 'normal'
  pause: PauseSpan | null
  last: PeriodSpan | null
  cycleLength: number
  /** 没有能用的周期，按默认 28 天估 */
  usesDefault: boolean
  periodLength: number
  next: CalendarDate | null
}

export interface DayMark {
  kind: Exclude<DayKind, null>
  /** 连着的一段从这天开始、到这天结束 */
  first: boolean
  last: boolean
}

export const DEFAULT_PERIOD_DAYS = 5
const RECENT = 6
const MIN_CYCLE = 15
const MAX_CYCLE = 60
/** 往后预测几个周期 */
const AHEAD = 3

const earlier = (a: CalendarDate, b: CalendarDate) => (a.compare(b) <= 0 ? a : b)

export const toPeriods = (records: Live<'period'>[]): PeriodSpan[] =>
  records
    .map((r) => ({
      id: r.id,
      start: parseDate(r.start),
      end: r.end === null ? null : parseDate(r.end),
      endEstimated: r.endEstimated,
      excluded: r.excluded,
    }))
    .sort((a, b) => a.start.compare(b.start))

export const toPauses = (records: Live<'pause'>[]): PauseSpan[] =>
  records
    .map((r) => ({
      id: r.id,
      start: parseDate(r.start),
      end: r.end === null ? null : parseDate(r.end),
      reason: r.reason,
    }))
    .sort((a, b) => a.start.compare(b.start))

export function cyclesOf(periods: PeriodSpan[], pauses: PauseSpan[]): Cycle[] {
  return periods.slice(0, -1).flatMap((period, i) => {
    const next = periods[i + 1]
    if (!next) return []
    const days = next.start.compare(period.start)
    const last = next.start.subtract({ days: 1 })
    const paused = pauses.some(
      (p) => p.start.compare(last) <= 0 && (p.end === null || p.end.compare(period.start) >= 0),
    )
    const gap = days < MIN_CYCLE || days > MAX_CYCLE
    const skip = period.excluded ? 'excluded' : gap ? 'gap' : paused ? 'paused' : null
    return [{ periodId: period.id, start: period.start, last, days, skip }]
  })
}

export const average = (numbers: number[]) =>
  numbers.length === 0 ? null : numbers.reduce((a, b) => a + b, 0) / numbers.length

/** 每次经期的天数；没结束和估算的不算 */
export const periodDays = (periods: PeriodSpan[]) =>
  periods.flatMap((p) => (p.end && !p.endEstimated ? [p.end.compare(p.start) + 1] : []))

const activePause = (pauses: PauseSpan[], today: CalendarDate) =>
  pauses.find(
    (p) => p.start.compare(today) <= 0 && (p.end === null || p.end.compare(today) >= 0),
  ) ?? null

export function forecastOf(
  periods: PeriodSpan[],
  pauses: PauseSpan[],
  today: CalendarDate,
): Forecast {
  const valid = cyclesOf(periods, pauses).filter((c) => c.skip === null)
  const cycle = average(valid.slice(-RECENT).map((c) => c.days))
  const period = average(periodDays(periods).slice(-RECENT))
  const cycleLength = Math.round(cycle ?? DEFAULT_CYCLE_DAYS)
  const last = periods.at(-1) ?? null
  const pause = activePause(pauses, today)
  // 暂停结束了，但最近一次经期是暂停前或暂停中的，还不能用来预测
  const waiting =
    last !== null &&
    pauses.some((p) => p.end && p.end.compare(today) < 0 && p.end.compare(last.start) >= 0)
  const status = pause ? 'paused' : !last ? 'none' : waiting ? 'waiting' : 'normal'
  return {
    status,
    pause,
    last,
    cycleLength,
    usesDefault: cycle === null,
    periodLength: Math.max(1, Math.round(period ?? DEFAULT_PERIOD_DAYS)),
    next: status === 'normal' && last ? last.start.add({ days: cycleLength }) : null,
  }
}

/** 日历上每一天的标记，键是 2026-12-10 这样的日期 */
export function marksOf(
  periods: PeriodSpan[],
  cycles: Cycle[],
  forecast: Forecast,
  today: CalendarDate,
): Map<string, DayMark> {
  const marks = new Map<string, DayMark>()
  const paint = (kind: DayMark['kind'], from: CalendarDate, to: CalendarDate) => {
    const days: string[] = []
    // 实际的经期最先画，后画的预测不会盖住它
    for (let d = from; d.compare(to) <= 0; d = d.add({ days: 1 })) {
      if (!marks.has(d.toString())) days.push(d.toString())
    }
    days.forEach((day, i) => {
      marks.set(day, { kind, first: i === 0, last: i === days.length - 1 })
    })
  }
  const paintFertile = (nextStart: CalendarDate) => {
    const ovulation = nextStart.subtract({ days: LUTEAL_DAYS })
    paint(
      'fertile',
      ovulation.subtract({ days: FERTILE_BEFORE }),
      ovulation.add({ days: FERTILE_AFTER }),
    )
    const mark = marks.get(ovulation.toString())
    if (mark?.kind === 'fertile') marks.set(ovulation.toString(), { ...mark, kind: 'ovulation' })
  }

  for (const p of periods) paint('period', p.start, p.end ?? today)
  for (const c of cycles) {
    if (c.skip === null || c.skip === 'excluded') paintFertile(c.last.add({ days: 1 }))
  }
  const { next, last, cycleLength, periodLength } = forecast
  if (!next || !last) return marks
  if (last.end === null) paint('predicted', today, last.start.add({ days: periodLength - 1 }))
  paintFertile(next)
  // 推迟以后，再往后的预测不可信，只留原来那一次
  const count = today.compare(next) > 0 ? 1 : AHEAD
  for (let i = 0; i < count; i++) {
    const start = next.add({ days: cycleLength * i })
    paint('predicted', start, start.add({ days: periodLength - 1 }))
    if (count > 1) paintFertile(start.add({ days: cycleLength }))
  }
  return marks
}

/** 某一天属于哪次经期 */
export const periodAt = (periods: PeriodSpan[], day: CalendarDate, today: CalendarDate) =>
  periods.find((p) => p.start.compare(day) <= 0 && day.compare(p.end ?? later(today, p.start)) <= 0)

const later = (a: CalendarDate, b: CalendarDate) => (a === earlier(a, b) ? b : a)
