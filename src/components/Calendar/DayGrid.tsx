import type { CalendarDate } from '@internationalized/date'
import { KIND_TEXT } from '../../lib/cycle-view'
import { dateText, monthText, weekdayOf, weekdayText } from '../../lib/dates'
import { useTheme } from '../../themes/store'
import { ThemePart } from '../ThemePart/ThemePart'
import css from './DayGrid.module.css'
import { DefaultDayMark } from './DefaultDayMark'
import { daysIn, weeksIn } from './days'
import type { CalendarProps, DayInfo } from './types'

const WEEKDAYS = ['一', '二', '三', '四', '五', '六', '日']

export function Weekdays() {
  return (
    <div role="row" className={css.row}>
      {WEEKDAYS.map((name) => (
        <span key={name} role="columnheader" aria-label={`周${name}`} className={css.weekday}>
          {name}
        </span>
      ))}
    </div>
  )
}

const spoken = (day: CalendarDate, info: DayInfo, today: boolean) =>
  [
    `${dateText(day)} ${weekdayText(day)}`,
    today ? '今天' : '',
    info.mark ? KIND_TEXT[info.mark.kind] : '',
    info.positive ? '试纸阳性' : '',
    info.dot ? '有记录' : '',
  ]
    .filter(Boolean)
    .join('，')

type DayGridProps = Omit<CalendarProps, 'onMonth' | 'earliest'> & { weekdays?: boolean }

/** 一个月的日期格子 */
export function DayGrid(props: DayGridProps) {
  const { month, selected, onSelect, today, info, weekdays = true } = props
  const { theme } = useTheme()
  const lead = weekdayOf(month)
  const has = (day: CalendarDate) => day.year === month.year && day.month === month.month
  // 整个月只占一个 Tab 位置，进来以后用方向键走
  const entry = has(selected) ? selected : has(today) ? today : month
  const cells = Array.from({ length: weeksIn(month) * 7 }, (_, i) => {
    const n = i - lead
    return n < 0 || n >= daysIn(month) ? null : month.add({ days: n })
  })
  return (
    <div role="grid" aria-label={monthText(month, today)} className={css.grid}>
      {weekdays && <Weekdays />}
      {Array.from({ length: weeksIn(month) }, (_, week) => (
        <div key={week} role="row" className={css.row}>
          {cells.slice(week * 7, week * 7 + 7).map((day, column) => {
            if (!day) return <span key={column} role="gridcell" />
            const about = info(day)
            const isToday = day.compare(today) === 0
            const isSelected = day.compare(selected) === 0
            return (
              <div key={column} role="gridcell" aria-selected={isSelected}>
                <button
                  type="button"
                  data-day={day.toString()}
                  data-today={isToday || undefined}
                  data-kind={about.mark?.kind}
                  tabIndex={day.compare(entry) === 0 ? 0 : -1}
                  aria-label={spoken(day, about, isToday)}
                  className={css.cell}
                  onClick={() => {
                    onSelect(day)
                  }}
                >
                  <ThemePart
                    part={theme.parts.DayMark}
                    standard={DefaultDayMark}
                    props={{ mark: about.mark, today: isToday, selected: isSelected, column }}
                  />
                  <span className={css.number}>{day.day}</span>
                  {about.dot && <span className={css.dot} />}
                  {about.positive && (
                    <span className={css.plus} aria-hidden="true">
                      +
                    </span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
      ))}
    </div>
  )
}
