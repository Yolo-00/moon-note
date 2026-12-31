import { Suspense } from 'react'
import { emptyView } from '../../lib/cycle-view'
import { cssVars, usePalette } from '../../themes/store'
import type { Theme } from '../../themes/types'
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary'
import { DefaultHero } from '../Hero/DefaultHero'
import css from './ThemePreview.module.css'

const VIEW = emptyView({ above: '', value: '', below: '' })
const DAYS = Array.from({ length: 15 }, (_, i) =>
  i < 4 ? css.period : i === 11 ? css.ovulation : i > 8 && i < 13 ? css.fertile : '',
)

/** 一套主题的小样子，用它自己的颜色和图形画 */
export function ThemePreview({ theme }: { theme: Theme }) {
  const palette = usePalette(theme)
  const Art = theme.parts.Hero ?? DefaultHero
  return (
    <span className={css.box} style={cssVars(theme, palette)} aria-hidden="true" inert>
      <span className={css.art}>
        <span className={css.scale}>
          <ErrorBoundary fallback={null}>
            <Suspense fallback={null}>
              <Art view={VIEW} plain />
            </Suspense>
          </ErrorBoundary>
        </span>
      </span>
      <span className={css.days}>
        {DAYS.map((name, i) => (
          <i key={i} className={name} />
        ))}
      </span>
      <span className={css.button} />
    </span>
  )
}
