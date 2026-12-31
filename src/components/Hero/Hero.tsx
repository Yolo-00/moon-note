import type { Lines } from '../../lib/cycle-view'
import { emptyView } from '../../lib/cycle-view'
import { useTheme } from '../../themes/store'
import { ThemePart } from '../ThemePart/ThemePart'
import { DefaultHero } from './DefaultHero'
import css from './Hero.module.css'
import type { HeroProps } from './types'

/** 首页图形。用哪个由当前主题的配置决定，没配或出错就用默认的 */
export function Hero(props: HeroProps) {
  const { theme } = useTheme()
  return (
    <div className={css.stage}>
      <ThemePart part={theme.parts.Hero} standard={DefaultHero} props={props} />
    </div>
  )
}

/** 不带任何周期信息的样子，用在解锁、设密码这些页面 */
export function PlainHero({ title, text }: { title: string; text: string }) {
  const lines: Lines = { above: '', value: title, below: text }
  return <Hero view={emptyView(lines)} plain />
}
