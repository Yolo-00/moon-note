import type { ComponentType } from 'react'
import type { AddMenuProps } from '../components/AddMenu/types'
import type { CalendarProps, DayMarkProps } from '../components/Calendar/types'
import type { BarsProps } from '../components/Charts/types'
import type { HeroProps } from '../components/Hero/types'
import type { LevelPickerProps } from '../components/Pickers/types'

export type Mode = 'light' | 'dark' | 'system'

/** 一套颜色，浅色和深色各填一份；少填一项类型检查会报错 */
export interface Palette {
  /** 页面背景渐变，从上到下 */
  background: [string, string, string]
  text: string
  textMuted: string
  /** 卡片底色，可半透明 */
  surface: string
  /** 弹窗底色，不能透明 */
  popup: string
  /** 图标、选中项、今天 */
  accent: string
  /** 主按钮渐变 */
  button: [string, string]
  onButton: string
  period: string
  onPeriod: string
  fertile: string
  onFertile: string
  ovulation: string
  onOvulation: string
  /** 顶部图形用的三种颜色 */
  art: [string, string, string]
  /** 压在顶部图形上的小字 */
  onArt: string
}

/** 圆角，单位 px */
export interface Shape {
  card: number
  control: number
  popup: number
}

/** 主题可以换掉的部件；收到的数据固定，见 docs/10-themes.md */
export interface Parts {
  /** 首页和解锁页的图形 */
  Hero: ComponentType<HeroProps>
  /** 月历怎么排、怎么翻月 */
  Calendar: ComponentType<CalendarProps>
  /** 日历里一天的底色和形状 */
  DayMark: ComponentType<DayMarkProps>
  /** 选心情 */
  MoodPicker: ComponentType<LevelPickerProps>
  /** 选经量 */
  LevelPicker: ComponentType<LevelPickerProps>
  /** 选要添加哪种记录；不配就在表单上方显示一排图标 */
  AddMenu: ComponentType<AddMenuProps>
  /** 周期长短图 */
  Bars: ComponentType<BarsProps>
  /** 保存后的动画，放在浮条后面 */
  SavedEffect: ComponentType
}

export interface ThemeInput {
  id: string
  name: string
  description: string
  colors: { light: Palette; dark: Palette }
  shape?: Partial<Shape>
  parts?: Partial<Parts>
}

export interface Theme extends ThemeInput {
  shape: Shape
  parts: Partial<Parts>
}

const DEFAULT_SHAPE: Shape = { card: 26, control: 18, popup: 30 }

/** 颜色必填，其他不写就用默认 */
export const defineTheme = (input: ThemeInput): Theme => ({
  ...input,
  shape: { ...DEFAULT_SHAPE, ...input.shape },
  parts: input.parts ?? {},
})
