import type { CalendarDate } from '@internationalized/date'
import type { ReactNode } from 'react'
import type { DayMark } from '../../lib/cycles'

export interface DayInfo {
  mark: DayMark | null
  /** 有其他记录，日期下面加小圆点 */
  dot: boolean
  /** 试纸阳性，右上角加“+” */
  positive: boolean
}

export interface CalendarProps {
  /** 正在看的月份，取当月 1 日 */
  month: CalendarDate
  onMonth: (month: CalendarDate) => void
  selected: CalendarDate
  onSelect: (day: CalendarDate) => void
  today: CalendarDate
  /** 最早一条记录所在的月份 */
  earliest: CalendarDate
  info: (day: CalendarDate) => DayInfo
  /** 颜色说明，放在月历下面 */
  legend?: ReactNode
}

export interface DayMarkProps {
  mark: DayMark | null
  today: boolean
  selected: boolean
  /** 星期几，周一是 0；色带换行时要断开 */
  column: number
}
