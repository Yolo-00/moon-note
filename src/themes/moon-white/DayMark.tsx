import type { DayMarkProps } from '../../components/Calendar/types'
import css from './DayMark.module.css'

/** 一天一个独立的圆点，不连成带 */
export default function RoundMark({ mark, today, selected }: DayMarkProps) {
  return (
    <>
      {mark && <span className={`${css.round} ${css[mark.kind]}`} />}
      {(today || selected) && (
        <span className={`${css.round} ${today ? css.today : css.selected}`} />
      )}
    </>
  )
}
