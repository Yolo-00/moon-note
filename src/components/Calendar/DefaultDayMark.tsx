import css from './DayMark.module.css'
import type { DayMarkProps } from './types'

/** 连着的几天是一条圆角色带，每周换行时断开；排卵日叠一个圆 */
export function DefaultDayMark({ mark, today, selected, column }: DayMarkProps) {
  const ring = today ? css.today : selected ? css.selected : undefined
  const band = mark?.kind === 'ovulation' ? 'fertile' : mark?.kind
  return (
    <>
      {mark && band && (
        <span
          className={`${css.shape} ${css.band} ${css[band]}`}
          data-start={mark.first || column === 0 || undefined}
          data-end={mark.last || column === 6 || undefined}
        />
      )}
      {mark?.kind === 'ovulation' && (
        <span className={`${css.shape} ${css.round} ${css.ovulation}`} />
      )}
      {ring && <span className={`${css.shape} ${css.round} ${ring}`} />}
    </>
  )
}
