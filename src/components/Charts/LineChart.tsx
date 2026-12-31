import { useState } from 'react'
import { Scrub } from '../Scrub/Scrub'
import css from './LineChart.module.css'
import { scaleOf } from './scale'

export interface LinePoint {
  /** 横向位置，0 到 1 */
  x: number
  value: number
  /** 选中时显示的日期 */
  label: string
}

interface LineChartProps {
  name: string
  unit: string
  digits: number
  /** 纵轴最少要有多高，避免把很小的变化画得很夸张 */
  minSpan: number
  points: readonly LinePoint[]
  ticks: readonly { x: number; label: string }[]
  /** 浅色底到哪里为止，0 到 1 */
  shadeTo?: number
}

const [LEFT, WIDTH, TOP, BOTTOM] = [34, 290, 20, 140]
const at = (x: number) => LEFT + x * WIDTH

/** 折线。点或滑动看某一天的数值，默认显示最新的 */
export function LineChart(props: LineChartProps) {
  const { name, unit, digits, minSpan, points, ticks, shadeTo } = props
  const [picked, setPicked] = useState<number | null>(null)
  const index = Math.min(picked ?? points.length - 1, points.length - 1)
  const current = points[index]
  if (!current) return null
  const scale = scaleOf(
    points.map((p) => p.value),
    minSpan,
  )
  const y = (v: number) => BOTTOM - ((v - scale.low) / (scale.high - scale.low)) * (BOTTOM - TOP)
  const text = current.value.toFixed(digits)
  const [cx, cy] = [at(current.x), y(current.value)]
  const isLatest = index === points.length - 1
  return (
    <div className={css.box}>
      <svg className={css.chart} viewBox="0 0 332 164" aria-hidden="true">
        {shadeTo !== undefined && shadeTo > 0 && (
          <rect x={LEFT} y="16" width={shadeTo * WIDTH} height="124" rx="6" className={css.shade} />
        )}
        {scale.ticks.map((v) => (
          <g key={v}>
            <line x1={LEFT} x2={LEFT + WIDTH} y1={y(v)} y2={y(v)} className={css.line} />
            <text x="28" y={y(v) + 4} textAnchor="end">
              {v.toFixed(scale.digits)}
            </text>
          </g>
        ))}
        {ticks.map((tick) => (
          <text
            key={tick.label}
            x={at(tick.x)}
            y="158"
            textAnchor={tick.x < 0.03 ? 'start' : tick.x > 0.97 ? 'end' : 'middle'}
          >
            {tick.label}
          </text>
        ))}
        <polyline
          points={points.map((p) => `${at(p.x).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')}
          className={css.path}
        />
        {!isLatest && <line x1={cx} x2={cx} y1={TOP} y2={BOTTOM} className={css.cursor} />}
        <circle cx={cx} cy={cy} r="4.5" className={css.mark} />
        <text
          x={Math.min(LEFT + WIDTH, Math.max(LEFT, cx))}
          y={cy + 20 > BOTTOM - 4 ? cy - 10 : cy + 20}
          textAnchor={current.x > 0.8 ? 'end' : current.x < 0.2 ? 'start' : 'middle'}
          className={css.value}
        >
          {isLatest ? text : `${current.label} ${text}`}
        </text>
      </svg>
      <Scrub
        label={`${name}，选一天看数值`}
        count={points.length}
        index={index}
        valueText={`${current.label}，${text} ${unit}`}
        onChange={setPicked}
        className={css.touch ?? ''}
        locate={(x) => {
          const target = (x * 332 - LEFT) / WIDTH
          const gaps = points.map((p) => Math.abs(p.x - target))
          return gaps.indexOf(Math.min(...gaps))
        }}
      />
    </div>
  )
}
