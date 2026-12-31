import type { KeyboardEvent, PointerEvent } from 'react'
import type { CycleDay } from '../../lib/cycle-view'
import css from './DaySlider.module.css'

interface DaySliderProps {
  days: CycleDay[]
  index: number
  onChange: (index: number) => void
  /** 手指位置对应第几天；x、y 是相对触摸区域的 0 到 1 */
  locate: (x: number, y: number) => number
  className?: string
}

/** 盖在图形上的透明触摸区域：点、滑、左右键都能选一天，读屏会念出日期和状态 */
export function DaySlider({ days, index, onChange, locate, className = '' }: DaySliderProps) {
  const last = days.length - 1
  const day = days[index]

  const pick = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    onChange(Math.min(last, Math.max(0, locate(x, y))))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    const target = {
      ArrowLeft: index - 1,
      ArrowDown: index - 1,
      ArrowRight: index + 1,
      ArrowUp: index + 1,
      Home: 0,
      End: last,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    onChange(Math.min(last, Math.max(0, target)))
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="选一天看看"
      aria-valuemin={1}
      aria-valuemax={days.length}
      aria-valuenow={index + 1}
      aria-valuetext={day && `${day.lines.above}，${day.lines.value}，${day.lines.below}`}
      className={`${css.area} ${className}`}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        pick(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) pick(event)
      }}
    />
  )
}
