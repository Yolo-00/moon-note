import css from './LineChart.module.css'

interface MonthBarsProps {
  name: string
  items: readonly { label: string; count: number }[]
}

/** 每月一根柱，数字写在柱顶 */
export function MonthBars({ name, items }: MonthBarsProps) {
  const max = Math.max(1, ...items.map((i) => i.count))
  const slot = 316 / items.length
  const width = Math.min(22, slot * 0.6)
  const summary = items.map((i) => `${i.label} ${i.count} 次`).join('，')
  return (
    <div className={css.box}>
      <svg
        className={css.chart}
        viewBox="0 0 332 164"
        role="img"
        aria-label={`${name}：${summary}`}
      >
        <line x1="8" x2="324" y1="140" y2="140" className={css.base} />
        {items.map((item, i) => {
          const height = (item.count / max) * 108
          const middle = 8 + slot * (i + 0.5)
          const x = middle - width / 2
          const top = 140 - height
          return (
            <g key={item.label}>
              {item.count > 0 && (
                <path
                  d={`M${x} 140V${top + 4}q0-4 4-4h${width - 8}q4 0 4 4V140Z`}
                  className={css.mark}
                />
              )}
              <text x={middle} y={top - 8} textAnchor="middle" className={css.value}>
                {item.count}
              </text>
              <text x={middle} y="158" textAnchor="middle">
                {item.label}
              </text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
