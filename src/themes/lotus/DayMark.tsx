import type { DayMarkProps } from '../../components/Calendar/types'
import css from './DayMark.module.css'

const PETAL = 'M20 2C34 10 38 26 20 42C2 26 6 10 20 2Z'
const RING = 'M20 3C33 11 37 26 20 41C3 26 7 11 20 3Z'

/** 一天一片竖着的花瓣 */
export default function PetalMark({ mark, today, selected }: DayMarkProps) {
  if (!mark && !today && !selected) return null
  return (
    <svg viewBox="0 0 40 44" className={css.petal} aria-hidden="true">
      {mark && <path d={PETAL} className={css[mark.kind]} />}
      {(today || selected) && <path d={RING} className={today ? css.today : css.selected} />}
    </svg>
  )
}
