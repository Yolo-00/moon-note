import type { CSSProperties } from 'react'
import { MenuOverlay } from '../../components/AddMenu/AddMenu'
import type { AddMenuProps } from '../../components/AddMenu/types'
import { Disc, Icon } from '../../components/Icon/Icon'
import type { EntryId } from '../../records/types'
import css from './AddMenu.module.css'

/** 常用的三个放内圈 */
const INNER: readonly EntryId[] = ['period', 'sex', 'mood']
const FAN = {
  inner: { from: 150, to: 30, radius: 90 },
  outer: { from: 168, to: 12, radius: 162 },
}

const point = (degree: number, radius: number) => {
  const a = (degree * Math.PI) / 180
  return { x: Math.cos(a) * radius, y: -Math.sin(a) * radius }
}

/** 从加号展开的扇面；大屏上在中间展开成一整圈 */
export default function FanMenu({ kinds, onPick, onClose }: AddMenuProps) {
  const inner = INNER.flatMap((id) => kinds.filter((k) => k.kind === id))
  const outer = kinds.filter((k) => !INNER.includes(k.kind))
  const placed = [
    ...inner.map((kind, i) => ({ kind, i, count: inner.length, ring: FAN.inner })),
    ...outer.map((kind, i) => ({ kind, i, count: outer.length, ring: FAN.outer })),
  ]
  return (
    <MenuOverlay onClose={onClose}>
      <div className={css.scrim} onClick={onClose} />
      <div className={css.fan}>
        <span className={css.ground} />
        {placed.map(({ kind, i, count, ring }, order) => {
          const share = count === 1 ? 0.5 : i / (count - 1)
          const fan = point(ring.from + (ring.to - ring.from) * share, ring.radius)
          const circle = point(90 - (order * 360) / placed.length, 150)
          const style = {
            '--x': `${fan.x}px`,
            '--y': `${fan.y}px`,
            '--cx': `${circle.x}px`,
            '--cy': `${circle.y}px`,
            '--delay': `${order * 20}ms`,
          } as CSSProperties // React 的类型里没有自定义属性
          return (
            <button
              key={kind.kind}
              type="button"
              className={css.item}
              style={style}
              onClick={() => {
                onPick(kind.kind)
              }}
            >
              <Disc name={kind.icon} warm={kind.warm} />
              {kind.name}
            </button>
          )
        })}
        <button type="button" aria-label="关闭" className={css.close} onClick={onClose}>
          <Icon name="plus" />
        </button>
      </div>
    </MenuOverlay>
  )
}
