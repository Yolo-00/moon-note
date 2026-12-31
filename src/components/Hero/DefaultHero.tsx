import { useState } from 'react'
import css from './DefaultHero.module.css'
import { HeroText } from './HeroText'
import type { HeroProps } from './types'

/** 柔光圆球：点一下换一种说法。没有配图形的主题都用它 */
export function DefaultHero({ view, plain = false }: HeroProps) {
  const [flipped, setFlipped] = useState(false)
  const { lines, alternate } = view
  const orb = <span className={css.orb} aria-hidden="true" />

  if (!alternate) {
    return (
      <div className={css.hero}>
        {orb}
        <HeroText lines={lines} plain={plain} />
      </div>
    )
  }
  return (
    <button
      type="button"
      className={css.hero}
      onClick={() => {
        setFlipped(!flipped)
      }}
    >
      {orb}
      <span key={String(flipped)} className={css.fade} aria-live="polite">
        <HeroText lines={flipped ? alternate : lines} />
      </span>
    </button>
  )
}
