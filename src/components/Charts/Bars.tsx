import { useTheme } from '../../themes/store'
import { ThemePart } from '../ThemePart/ThemePart'
import css from './Bars.module.css'
import type { BarsProps } from './types'

function DefaultBars({ items, onPick }: BarsProps) {
  const max = Math.max(...items.map((i) => i.days))
  return (
    <div className={css.list}>
      {items.map((item) => (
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
            <span className={css.bar} style={{ width: `${(item.days / max) * 91}%` }} />
            {!item.counted && <span className={css.skip}>不计入平均</span>}
          </span>
          <span>
            {item.days}
            <span className="hidden"> 天</span>
          </span>
        </button>
      ))}
    </div>
  )
}

/** 周期长短图，点一条看详情。画法由当前主题决定 */
export function Bars(props: BarsProps) {
  const { theme } = useTheme()
  return <ThemePart part={theme.parts.Bars} standard={DefaultBars} props={props} />
}

/** 横条排行 */
export function Ranks({
  items,
}: {
  items: readonly { id: string; name: string; count: number }[]
}) {
  const max = Math.max(...items.map((i) => i.count))
  return (
    <ol className={css.ranks}>
      {items.map((item) => (
        <li key={item.id} className={css.rank}>
          <span className={css.name}>{item.name}</span>
          <span className={css.bar} style={{ width: `${(item.count / max) * 100}%` }} />
          <span>{item.count} 次</span>
        </li>
      ))}
    </ol>
  )
}
