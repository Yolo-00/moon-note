import type { BarsProps } from '../../components/Charts/types'
import css from './Bars.module.css'

/** 每个周期一条细线，末端一个圆点 */
export default function LineBars({ items, onPick }: BarsProps) {
  const max = Math.max(...items.map((i) => i.days))
  return (
    <div className={css.list}>
      {items.map((item) => {
        const share = `${(item.days / max) * 94}%`
        return (
          <button
            key={item.id}
            type="button"
            className={css.row}
            data-skip={!item.counted || undefined}
            onClick={() => {
              onPick(item.id)
            }}
          >
            <span className={css.label}>{item.label}</span>
            <span>
              <span className={css.track}>
                <span className={css.line} style={{ width: share }} />
                <span className={css.dot} style={{ left: share }} />
              </span>
              {!item.counted && <span className={css.skip}>不计入平均</span>}
            </span>
            <span>
              {item.days}
              <span className="hidden"> 天</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}
