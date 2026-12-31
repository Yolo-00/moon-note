import type { Lines } from '../../lib/cycle-view'
import css from './HeroText.module.css'

/** 图形上的三行字；字号由各图形用 --hero-number、--hero-word、--hero-small 决定 */
export function HeroText({ lines, plain = false }: { lines: Lines; plain?: boolean }) {
  const { above, value, unit, below } = lines
  const middle = plain ? (value.length <= 3 ? css.name : css.heading) : unit ? css.number : css.word
  return (
    <span className={css.text}>
      {above && <span className={css.small}>{above}</span>}
      <span className={middle}>
        {value}
        {unit && <span className={css.unit}>{unit}</span>}
      </span>
      {below && <span className={css.small}>{below}</span>}
    </span>
  )
}
