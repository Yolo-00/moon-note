import type { ReactNode } from 'react'
import { Disc, Icon, type IconName } from '../Icon/Icon'
import css from './Card.module.css'

interface CardProps {
  title?: string
  hint?: string
  tinted?: boolean
  children: ReactNode
}

export function Card({ title, hint, tinted = false, children }: CardProps) {
  return (
    <section className={`${css.card} ${tinted ? css.tinted : ''}`}>
      {title !== undefined && <h2>{title}</h2>}
      {hint !== undefined && <p className={css.hint}>{hint}</p>}
      {children}
    </section>
  )
}

/** 一行一项的卡片 */
export const ListCard = ({ children }: { children: ReactNode }) => (
  <div className={`${css.card} ${css.list}`}>{children}</div>
)

interface LinkRowProps {
  label: string
  value?: string
  onPress: () => void
}

/** 点了进入下一页或打开弹窗 */
export function LinkRow({ label, value, onPress }: LinkRowProps) {
  return (
    <button type="button" className={css.row} onClick={onPress}>
      <span className={css.name}>{label}</span>
      <span className={css.value}>{value}</span>
      <Icon name="right" />
    </button>
  )
}

interface InfoRowProps {
  icon?: IconName
  warm?: boolean
  title: ReactNode
  detail?: ReactNode
  /** 右边的内容 */
  children?: ReactNode
}

/** 只看不点的一行 */
export function InfoRow({ icon, warm = false, title, detail, children }: InfoRowProps) {
  return (
    <div className={css.row}>
      {icon && <Disc name={icon} warm={warm} />}
      <div className={css.name}>
        {title}
        {detail !== undefined && <span className={css.small}>{detail}</span>}
      </div>
      {children}
    </div>
  )
}
