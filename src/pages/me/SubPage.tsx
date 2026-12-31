import { useEffect, type ReactNode } from 'react'
import { PageHead } from '../../components/PageHead/PageHead'
import { useBackLayer } from '../../state/hooks'
import css from './me.module.css'

interface SubPageProps {
  title: string
  /** 正在处理、不能离开时返回 false */
  onBack: () => unknown
  /** 用满宽度，默认最宽 560 */
  wide?: boolean
  children: ReactNode
}

/** 从“我的”进去的二级页面，左上角和手机返回键都能回去 */
export function SubPage({ title, onBack, wide = false, children }: SubPageProps) {
  useBackLayer(() => onBack() !== false)
  useEffect(() => {
    scrollTo(0, 0)
  }, [])
  return (
    <div className={wide ? '' : css.sub}>
      <PageHead title={title} onBack={() => void onBack()} />
      {children}
    </div>
  )
}
