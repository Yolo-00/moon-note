import type { CycleView } from '../../lib/cycle-view'

/** 每套主题的顶部图形收到的都是这一份，自己不算周期 */
export interface HeroProps {
  view: CycleView
  /** 解锁页等地方只当装饰：不带日期，文字放大 */
  plain?: boolean
}
