import type { CycleDay } from '../../lib/cycle-view'
import { Scrub } from '../Scrub/Scrub'
import css from './DaySlider.module.css'

interface DaySliderProps {
  days: CycleDay[]
  index: number
  onChange: (index: number) => void
  locate: (x: number, y: number) => number
  className?: string
}

/** 在图形上选一天，读屏会念出日期和状态 */
export function DaySlider({ days, index, onChange, locate, className = '' }: DaySliderProps) {
  const day = days[index]
  return (
    <Scrub
      label="选一天看看"
      count={days.length}
      index={index}
      valueText={day ? `${day.lines.above}，${day.lines.value}，${day.lines.below}` : ''}
      onChange={onChange}
      locate={locate}
      className={`${css.area} ${className}`}
    />
  )
}
