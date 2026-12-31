import type { ReactNode } from 'react'
import { Icon, type IconName } from '../Icon/Icon'
import css from './Shell.module.css'

export type Tab = 'calendar' | 'stats' | 'find' | 'me'

const TABS: readonly { id: Tab; name: string; icon: IconName }[] = [
  { id: 'calendar', name: '日历', icon: 'calendar' },
  { id: 'stats', name: '统计', icon: 'chart' },
  { id: 'find', name: '查询', icon: 'search' },
  { id: 'me', name: '我的', icon: 'person' },
]

interface ShellProps {
  tab: Tab
  onTab: (tab: Tab) => void
  onAdd: () => void
  children: ReactNode
}

/** 导航加内容。手机在底部，宽屏在左边 */
export function Shell({ tab, onTab, onAdd, children }: ShellProps) {
  const item = ({ id, name, icon }: (typeof TABS)[number]) => (
    <button
      key={id}
      type="button"
      className={css.item}
      aria-current={id === tab ? 'page' : undefined}
      onClick={() => {
        onTab(id)
      }}
    >
      <Icon name={icon} />
      {name}
    </button>
  )
  return (
    <div className={css.app}>
      <main className={css.main}>
        <div className={css.wrap}>{children}</div>
      </main>
      <nav className={css.nav} aria-label="主要页面">
        <span className={css.brand}>月笺</span>
        {TABS.slice(0, 2).map(item)}
        <button
          type="button"
          className={`${css.item} ${css.add}`}
          aria-label="添加记录"
          onClick={onAdd}
        >
          <span className={css.plus}>
            <Icon name="plus" />
          </span>
          <span className={css.addText}>添加记录</span>
        </button>
        {TABS.slice(2).map(item)}
      </nav>
    </div>
  )
}
