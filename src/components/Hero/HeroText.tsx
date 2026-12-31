import type { Lines } from '../../lib/cycle-view'
import css from './HeroText.module.css'

/** 图形上的三行字；字号由各图形用 --hero-number、--hero-word、--hero-small 决定 */
export function HeroText({ lines }: { lines: Lines }) {
  return (
    <span className={css.text}>
      <span className={css.small}>{lines.above}</span>
      <span className={lines.unit ? css.number : css.word}>
        {lines.value}
        {lines.unit && <span className={css.unit}>{lines.unit}</span>}
      </span>
      <span className={css.small}>{lines.below}</span>
    </span>
  )
}
