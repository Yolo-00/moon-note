import type { BarsProps } from '../../components/Charts/types'
import css from './Bars.module.css'

const SLOT = 51.6
const GROUND = 172
/** 花茎从 0 天开始画；特别长的周期按比例压低 */
const TALLEST = 129

/** 每个周期一枝花，花茎有多高就是多少天 */
export default function FlowerBars({ items, onPick }: BarsProps) {
  const longest = Math.max(30, ...items.map((i) => i.days))
  return (
    <div className={css.scroll}>
      <ol
        className={css.list}
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(48px, 1fr))` }}
      >
        {items.map((item) => {
          const top = GROUND - (item.days / longest) * TALLEST
          return (
            <li key={item.id}>
              <button
                type="button"
                className={css.flower}
                data-skip={!item.counted || undefined}
                onClick={() => {
                  onPick(item.id)
                }}
              >
                <svg viewBox={`0 0 ${SLOT} 180`} aria-hidden="true">
                  <path d={`M${SLOT / 2} ${GROUND}V${top}`} className={css.stem} />
                  {[0, 72, 144, 216, 288].map((r) => (
                    <path
                      key={r}
                      d="M0 0C-6 -5 -5 -12 0 -13C5 -12 6 -5 0 0Z"
                      transform={`translate(${SLOT / 2} ${top}) rotate(${r})`}
                      className={css.petal}
                    />
                  ))}
                  <circle cx={SLOT / 2} cy={top} r="2.5" className={css.heart} />
                  <text x={SLOT / 2} y={top - 19} textAnchor="middle">
                    {item.days}
                  </text>
                </svg>
                <span className="hidden">
                  {item.label}开始，{item.days} 天
                </span>
                <span aria-hidden="true">{item.short}</span>
                {!item.counted && <small>不计入</small>}
              </button>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
