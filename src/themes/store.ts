import { useSyncExternalStore } from 'react'
import { isObject } from '../lib/validate'
import { readSetting } from '../settings/define'
import { modeSetting, themeSetting } from '../settings/registry'
import { defaultTheme, themes } from './config'
import type { Mode, Palette, Theme } from './types'

// 同一账号下的 Pages 网站共用浏览器存储，所以带前缀
const KEY = 'moon-note-theme'

export interface Choice {
  id: string
  mode: Mode
}

/** 存的内容可能是旧的、损坏的或已停用的主题，认不出就用默认 */
export function parseChoice(raw: string | null): Choice {
  let saved: unknown
  try {
    saved = JSON.parse(raw ?? 'null')
  } catch {
    saved = null
  }
  const value = isObject(saved) ? saved : {}
  return { id: readSetting(themeSetting, value.id), mode: readSetting(modeSetting, value.mode) }
}

export const cssVars = (theme: Theme, p: Palette): Record<string, string> => ({
  '--background': `linear-gradient(180deg, ${p.background.join(', ')})`,
  '--background-top': p.background[0],
  '--text': p.text,
  '--text-muted': p.textMuted,
  '--surface': p.surface,
  '--popup': p.popup,
  // 深色下弹窗和背景都暗，加一圈细线才看得出边界
  '--popup-line':
    p === theme.colors.dark
      ? `inset 0 0 0 1px color-mix(in srgb, ${p.text} 24%, transparent)`
      : 'none',
  '--accent': p.accent,
  '--button': `linear-gradient(140deg, ${p.button.join(', ')})`,
  '--on-button': p.onButton,
  '--period': p.period,
  '--on-period': p.onPeriod,
  '--fertile': p.fertile,
  '--on-fertile': p.onFertile,
  '--ovulation': p.ovulation,
  '--on-ovulation': p.onOvulation,
  '--art-1': p.art[0],
  '--art-2': p.art[1],
  '--art-3': p.art[2],
  '--on-art': p.onArt,
  '--radius-card': `${theme.shape.card}px`,
  '--radius-control': `${theme.shape.control}px`,
  '--radius-popup': `${theme.shape.popup}px`,
  '--bar': `color-mix(in srgb, ${p.accent} 62%, ${p.background[1]})`,
  // 下面几项各主题都一样：弹窗后面的暗层、浮条阴影、打印用的纸
  '--scrim': 'rgb(45 28 38 / 32%)',
  '--shadow': 'rgb(90 60 75 / 45%)',
  '--paper': '#ffffff',
  '--ink': '#333333',
  '--ink-muted': '#666666',
  '--ink-line': '#e6e6e6',
})

const read = (): string | null => {
  try {
    return localStorage.getItem(KEY)
  } catch {
    // 浏览器禁止存储时照样能用，只是记不住选择
    return null
  }
}

const systemDark = matchMedia('(prefers-color-scheme: dark)')
const listeners = new Set<() => void>()
let choice = parseChoice(read())

const themeOf = (id: string): Theme => themes.find((t) => t.id === id) ?? defaultTheme

const isDark = () => choice.mode === 'dark' || (choice.mode === 'system' && systemDark.matches)

function apply() {
  const theme = themeOf(choice.id)
  const dark = isDark()
  const palette = theme.colors[dark ? 'dark' : 'light']
  const root = document.documentElement
  for (const [name, value] of Object.entries(cssVars(theme, palette))) {
    root.style.setProperty(name, value)
  }
  root.style.colorScheme = dark ? 'dark' : 'light'
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', palette.background[0])
}

/** 先把这套主题的部件都取好，点的时候才不用等 */
export function preloadParts(theme: Theme) {
  for (const item of Object.values(theme.parts)) item.preload()
}

function update(next: Choice) {
  choice = next
  apply()
  preloadParts(themeOf(choice.id))
  listeners.forEach((listener) => {
    listener()
  })
}

export function setTheme(patch: Partial<Choice>) {
  update({ ...choice, ...patch })
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // 存不了就只在本次生效
  }
}

/** 渲染前调用一次，避免先闪一下默认颜色 */
export function startTheme() {
  apply()
  preloadParts(themeOf(choice.id))
  systemDark.addEventListener('change', () => {
    update(choice)
  })
  // 另一个标签页换了主题，这里跟着换；key 为 null 表示存储被清空
  addEventListener('storage', (event) => {
    if (event.key === KEY || event.key === null) update(parseChoice(read()))
  })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useTheme() {
  const current = useSyncExternalStore(subscribe, () => choice)
  return { ...current, theme: themeOf(current.id) }
}

/** 清空全部数据时，连主题的选择也回到默认 */
export function resetTheme() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // 本来就没存上
  }
  update(parseChoice(null))
}

/** 某一套主题在当前深浅色下的颜色，给主题预览用 */
export function usePalette(theme: Theme): Palette {
  const dark = useSyncExternalStore(subscribe, isDark)
  return theme.colors[dark ? 'dark' : 'light']
}
