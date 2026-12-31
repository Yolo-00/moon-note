import {
  getDayOfWeek,
  getLocalTimeZone,
  now,
  parseDate,
  today,
  type CalendarDate,
} from '@internationalized/date'

const WEEKDAYS = '一二三四五六日'

export const currentDate = (): CalendarDate => today(getLocalTimeZone())

/** 现在的本地时间，精确到分钟 */
export const currentTime = (): string => now(getLocalTimeZone()).toString().slice(0, 16)

export const dayOf = (at: string) => at.slice(0, 10)
export const timeOf = (at: string) => at.slice(11, 16)

/** 周一是 0 */
export const weekdayOf = (date: CalendarDate) => getDayOfWeek(date, 'zh-CN', 'mon')

/** 12月10日；给了 today 且不是同一年时写上年份 */
export const dateText = (date: CalendarDate, today?: CalendarDate) =>
  `${today && today.year !== date.year ? `${date.year}年` : ''}${date.month}月${date.day}日`

export const dateTextOf = (iso: string, today?: CalendarDate) => dateText(parseDate(iso), today)

export const weekdayText = (date: CalendarDate) => `周${WEEKDAYS[weekdayOf(date)] ?? ''}`

export const monthText = (date: CalendarDate, today: CalendarDate) =>
  `${today.year === date.year ? '' : `${date.year}年`}${date.month}月`

/** 12月4日至8日，跨月时写全 */
export function rangeText(start: string, end: string | null) {
  const from = parseDate(start)
  if (end === null) return `${dateText(from)}开始，还没结束`
  if (start === end) return dateText(from)
  const to = parseDate(end)
  const sameMonth = from.year === to.year && from.month === to.month
  return `${dateText(from)}至${sameMonth ? `${to.day}日` : dateText(to)}`
}

/** 毫秒时间戳写成 12月10日 21:46 */
export function stampText(stamp: number) {
  const d = new Date(stamp)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
