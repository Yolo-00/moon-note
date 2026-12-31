import { Suspense, type ComponentType } from 'react'
import { useTheme } from '../../themes/store'
import { ErrorBoundary } from '../ErrorBoundary/ErrorBoundary'

interface ThemePartProps<P extends object> {
  /** 当前主题配的部件；没配就是 undefined */
  part: ComponentType<P> | undefined
  /** 默认部件，主题的部件加载失败或出错时也换回它 */
  standard: ComponentType<P>
  props: P
}

/** 由主题决定用哪个部件，页面不用知道当前是哪套主题 */
export function ThemePart<P extends object>({
  part,
  standard: Standard,
  props,
}: ThemePartProps<P>) {
  const { theme } = useTheme()
  const Part = part ?? Standard
  return (
    <ErrorBoundary key={theme.id} fallback={<Standard {...props} />}>
      <Suspense fallback={<span hidden data-loading />}>
        <Part {...props} />
      </Suspense>
    </ErrorBoundary>
  )
}
