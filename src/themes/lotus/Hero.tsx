import { useState } from 'react'
import { DaySlider } from '../../components/Hero/DaySlider'
import { HeroText } from '../../components/Hero/HeroText'
import type { HeroProps } from '../../components/Hero/types'
import css from './Hero.module.css'

const SIZE = 250
const MID = SIZE / 2
const INNER = 62
/** 28 片时花瓣最宽 13，天数多就收窄，免得挤在一起 */
const HALF_WIDTH = 13

function petalPath(length: number, count: number) {
  const w = HALF_WIDTH * Math.min(1, 28 / count)
  const base = MID - INNER
  const tip = base - length
  return `M${MID} ${base}C${MID - w} ${base - 14} ${MID - w * 0.77} ${tip + 8} ${MID} ${tip}C${MID + w * 0.77} ${tip + 8} ${MID + w} ${base - 14} ${MID} ${base}Z`
}

/** 一圈花瓣，一片是一天 */
export default function PetalHero({ view, plain = false }: HeroProps) {
  const [picked, setPicked] = useState<number | null>(null)
  const { cycle, cycleLength: count, status } = view
  const hasDays = cycle.length > 0
  // 推迟时停在最后一片
  const todayIndex = view.today === null ? -1 : Math.min(view.today, count) - 1
  const selected = picked ?? todayIndex
  const pickedDay = picked === null || picked === todayIndex ? undefined : cycle[picked]

  const petals = Array.from({ length: count }, (_, i) => {
    const kind = cycle[i]?.kind ?? null
    const past = i <= todayIndex
    const on = i === selected
    const color = kind ?? (past && status !== 'paused' ? 'past' : 'empty')
    const faint = kind !== null && !past && !on
    return (
      <g key={i} transform={`rotate(${(i * 360) / count} ${MID} ${MID})`}>
        <path
          d={petalPath(on ? 60 : past ? 46 : 36, count)}
          data-today={i === todayIndex || undefined}
          className={`${css.petal} ${css[color]} ${on ? css.on : ''} ${faint ? css.faint : ''}`}
        />
      </g>
    )
  })

  const text = <HeroText lines={pickedDay?.lines ?? view.lines} plain={plain} />
  return (
    <div className={css.hero}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className={css.art} aria-hidden="true">
        {petals}
      </svg>
      {hasDays && (
        <DaySlider
          days={cycle}
          index={Math.max(0, selected)}
          onChange={setPicked}
          className={css.ring}
          locate={(x, y) => {
            const turn = Math.atan2(x - 0.5, 0.5 - y) / (Math.PI * 2)
            return Math.round((turn + 1) * count) % count
          }}
        />
      )}
      {pickedDay ? (
        <button
          type="button"
          className={css.center}
          onClick={() => {
            setPicked(null)
          }}
        >
          {text}
          <span className={css.hidden}>，回到今天</span>
        </button>
      ) : (
        <div className={css.center}>{text}</div>
      )}
    </div>
  )
}
