import type { CalendarDate } from '@internationalized/date'
import { useEffect, useRef, type KeyboardEvent, type RefObject } from 'react'
import { weekdayOf } from '../../lib/dates'

export const daysIn = (month: CalendarDate) => month.calendar.getDaysInMonth(month)

/** 一个月占几行 */
export const weeksIn = (month: CalendarDate) => Math.ceil((weekdayOf(month) + daysIn(month)) / 7)

/** 方向键换日期，焦点跟着走；翻到别的月也一样 */
export function useDayKeys(
  box: RefObject<HTMLElement | null>,
  selected: CalendarDate,
  onSelect: (day: CalendarDate) => void,
) {
  const follow = useRef(false)
  useEffect(() => {
    if (!follow.current) return
    follow.current = false
    box.current
      ?.querySelector<HTMLElement>(`[data-day="${selected.toString()}"]`)
      ?.focus({ preventScroll: true })
  }, [box, selected])

  return (event: KeyboardEvent) => {
    const next = {
      ArrowLeft: () => selected.subtract({ days: 1 }),
      ArrowRight: () => selected.add({ days: 1 }),
      ArrowUp: () => selected.subtract({ weeks: 1 }),
      ArrowDown: () => selected.add({ weeks: 1 }),
      PageUp: () => selected.subtract({ months: 1 }),
      PageDown: () => selected.add({ months: 1 }),
    }[event.key]
    if (!next) return
    event.preventDefault()
    follow.current = true
    onSelect(next())
  }
}
