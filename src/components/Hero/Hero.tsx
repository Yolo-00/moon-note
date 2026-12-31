import { Suspense } from 'react'
import { useTheme } from '../../themes/store'
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary'
import { DefaultHero } from './DefaultHero'
import css from './Hero.module.css'
import type { HeroProps } from './types'

/** 首页图形。用哪个由当前主题的配置决定，没配或出错就用默认的 */
export function Hero({ view }: HeroProps) {
  const { theme } = useTheme()
  const Part = theme.parts.Hero ?? DefaultHero
  return (
    <div className={css.stage}>
      <ErrorBoundary key={theme.id} fallback={<DefaultHero view={view} />}>
        <Suspense fallback={null}>
          <Part view={view} />
        </Suspense>
      </ErrorBoundary>
    </div>
  )
}
