import { defaultTheme, themes } from '../themes/config'
import type { Mode } from '../themes/types'
import { defineSetting, type Setting } from './define'

const MODES: readonly Mode[] = ['light', 'dark', 'system']

export const themeSetting = defineSetting<string>({
  id: 'theme',
  defaultValue: defaultTheme.id,
  exported: true,
  parse: (raw) => themes.find((t) => t.id === raw)?.id,
})

export const modeSetting = defineSetting<Mode>({
  id: 'mode',
  defaultValue: 'system',
  exported: true,
  parse: (raw) => MODES.find((m) => m === raw),
})

/** 全部设置项；加一项就在这里登记 */
export const settings: readonly Setting<unknown>[] = [themeSetting, modeSetting]
