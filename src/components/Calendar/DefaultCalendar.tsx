import { useRef, useState } from 'react'
import { DayGrid } from './DayGrid'
import { useDayKeys } from './days'
import css from './DefaultCalendar.module.css'
import type { CalendarProps } from './types'

const SWIPE = 50

/** 一次看一个月，左右滑动翻月 */
export function DefaultCalendar(props: CalendarProps) {
  const { month, onMonth, selected, onSelect } = props
  const box = useRef<HTMLDivElement>(null)
  const start = useRef<{ x: number; y: number } | null>(null)
  const onKeyDown = useDayKeys(box, selected, onSelect)
  // 记住上一个月，才知道从哪边滑进来
  const [shown, setShown] = useState({ month, from: 0 })
  if (shown.month.compare(month) !== 0) {
    setShown({ month, from: Math.sign(month.compare(shown.month)) })
  }
  return (
    <div
      ref={box}
      className={css.box}
      onKeyDown={onKeyDown}
      onTouchStart={(event) => {
        const touch = event.touches[0]
        start.current = touch ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchEnd={(event) => {
        const touch = event.changedTouches[0]
        if (!touch || !start.current) return
        const dx = touch.clientX - start.current.x
        const dy = touch.clientY - start.current.y
        start.current = null
        if (Math.abs(dx) > SWIPE && Math.abs(dx) > Math.abs(dy) * 2) {
          onMonth(month.add({ months: dx < 0 ? 1 : -1 }))
        }
      }}
    >
      <div key={month.toString()} className={css.page} data-from={shown.from}>
        <DayGrid {...props} />
      </div>
      {props.legend}
    </div>
  )
}
