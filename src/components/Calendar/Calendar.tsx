import { useTheme } from '../../themes/store'
import { ThemePart } from '../ThemePart/ThemePart'
import { DefaultCalendar } from './DefaultCalendar'
import type { CalendarProps } from './types'

/** 月历。怎么排、怎么翻月由当前主题决定 */
export function Calendar(props: CalendarProps) {
  const { theme } = useTheme()
  return <ThemePart part={theme.parts.Calendar} standard={DefaultCalendar} props={props} />
}
