import { useState } from 'react'
import { DaySlider } from '../../components/Hero/DaySlider'
import { HeroText } from '../../components/Hero/HeroText'
import type { HeroProps } from '../../components/Hero/types'
import { moonPhase } from '../../lib/cycle-view'
import css from './Hero.module.css'

const MOON = { x: 268, y: 82, r: 66 }
/** 没有周期信息时画一弯细月 */
const CRESCENT = 0.22
/** 周期头尾的月亮最少也留一道细边，全暗时像图片没加载出来 */
const THIN = 0.07

/** 弧线上的点，t 从 0 到 1 */
const arcPoint = (t: number) => ({ x: 10 + 330 * t, y: 206 - 184 * t * (1 - t) })

function moonPath(lit: number, waxing: boolean) {
  const { x, y, r } = MOON
  const bulge = r * Math.abs(1 - 2 * lit)
  // 外缘在亮的一边，内缘是明暗交界线
  const outer = waxing ? 1 : 0
  const inner = lit < 0.5 ? 1 - outer : outer
  return `M${x} ${y - r}A${r} ${r} 0 0 ${outer} ${x} ${y + r}A${bulge} ${r} 0 0 ${inner} ${x} ${y - r}Z`
}

/** 月亮随周期由缺到圆，下面的弧线可以拖 */
export default function MoonHero({ view, plain = false }: HeroProps) {
  return plain ? <FullMoon view={view} /> : <MoonAndArc view={view} />
}

/** 解锁页等地方：圆月在上，字在下 */
function FullMoon({ view }: HeroProps) {
  return (
    <div className={css.plainHero}>
      <svg viewBox="0 0 132 132" className={css.fullMoon} aria-hidden="true">
        <circle cx="66" cy="66" r="60" className={css.glow} />
        <circle cx="66" cy="66" r="60" className={css.lit} />
      </svg>
      <HeroText lines={view.lines} plain />
    </div>
  )
}

function MoonAndArc({ view }: HeroProps) {
  const { nearby, status, today } = view
  const todayIndex = nearby.findIndex((day) => day.offset === 0)
  const [picked, setPicked] = useState<number | null>(null)
  const index = picked ?? todayIndex
  const pickedDay = index === todayIndex ? undefined : nearby[index]

  const still = status === 'none' || status === 'paused'
  const phase = still
    ? { lit: CRESCENT, waxing: true }
    : moonPhase(pickedDay ? pickedDay.cycleDay : today, view)
  const handle = arcPoint(index / Math.max(1, nearby.length - 1))

  return (
    <div className={css.hero}>
      <svg viewBox="0 0 350 232" className={css.art} aria-hidden="true">
        <circle cx={MOON.x} cy={MOON.y} r={MOON.r} className={css.glow} />
        {/* 先垫一层背景色，免得后面的光把暗面照灰 */}
        <circle cx={MOON.x} cy={MOON.y} r={MOON.r} className={css.base} />
        <circle cx={MOON.x} cy={MOON.y} r={MOON.r} className={css.shade} />
        <path d={moonPath(Math.max(phase.lit, THIN), phase.waxing)} className={css.lit} />
        {nearby.length > 0 && (
          <>
            <path d="M10 206Q175 114 340 206" className={css.arc} />
            {nearby.map((day, i) => {
              const { x, y } = arcPoint(i / (nearby.length - 1))
              return (
                <circle
                  key={day.offset}
                  cx={x}
                  cy={y}
                  r={day.kind ? 5 : 3}
                  className={css[day.kind ?? 'plain']}
                />
              )
            })}
            <circle cx={handle.x} cy={handle.y} r="13" className={css.handle} />
            <circle cx={handle.x} cy={handle.y} r="4" className={css.pin} />
          </>
        )}
      </svg>
      <div className={css.text}>
        <HeroText lines={pickedDay?.lines ?? view.lines} />
      </div>
      {pickedDay && (
        <button
          type="button"
          aria-label="回到今天"
          className={css.moon}
          onClick={() => {
            setPicked(null)
          }}
        />
      )}
      {nearby.length > 0 && (
        <DaySlider
          days={nearby}
          index={index}
          onChange={setPicked}
          className={css.track}
          locate={(x) => Math.round(((x * 350 - 10) / 330) * (nearby.length - 1))}
        />
      )}
    </div>
  )
}
