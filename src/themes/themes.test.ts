import { describe, expect, it, vi } from 'vitest'
import { defaultTheme, themes } from './config'
import type { Palette } from './types'

vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: vi.fn() }))
const { cssVars, parseChoice } = await import('./store')

interface Color {
  rgb: [number, number, number]
  alpha: number
}

function parse(text: string): Color {
  const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(text)
  if (hex) {
    return { rgb: [1, 2, 3].map((i) => parseInt(hex[i] ?? '', 16)) as Color['rgb'], alpha: 1 }
  }
  const rgba = /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(text)
  if (rgba) {
    return { rgb: [1, 2, 3].map((i) => Number(rgba[i])) as Color['rgb'], alpha: Number(rgba[4]) }
  }
  throw new Error(`颜色只能写 #rrggbb 或 rgba(r,g,b,a)：${text}`)
}

const over = (top: Color, bottom: Color): Color => {
  const mix = (a: number, b: number) => a * top.alpha + b * (1 - top.alpha)
  const [r, g, b] = top.rgb
  const [x, y, z] = bottom.rgb
  return { rgb: [mix(r, x), mix(g, y), mix(b, z)], alpha: 1 }
}

const luminance = ({ rgb }: Color) => {
  const linear = (v: number) =>
    v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4
  return 0.2126 * linear(rgb[0]) + 0.7152 * linear(rgb[1]) + 0.0722 * linear(rgb[2])
}

const contrast = (a: Color, b: Color) => {
  const [x, y] = [luminance(a), luminance(b)]
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** 所有会出现小字的组合：名称、文字、底色 */
function pairs(p: Palette): [string, string, Color][] {
  const grounds = [
    ...p.background.flatMap((b) => [parse(b), over(parse(p.surface), parse(b))]),
    parse(p.popup),
  ]
  return [
    ['经期', p.onPeriod, parse(p.period)],
    ['易孕期', p.onFertile, parse(p.fertile)],
    ['排卵日', p.onOvulation, parse(p.ovulation)],
    ...p.button.map((b): [string, string, Color] => ['按钮', p.onButton, parse(b)]),
    // 图形部件出错时每套主题都会换回默认圆球，所以都要够清楚
    ...p.art.map((b): [string, string, Color] => ['图形上的小字', p.onArt, parse(b)]),
    ...grounds.flatMap((g): [string, string, Color][] => [
      ['正文', p.text, g],
      ['次要文字', p.textMuted, g],
      ['强调色', p.accent, g],
    ]),
  ]
}

describe('主题配置', () => {
  it('id 不重复，默认主题在列表里', () => {
    const ids = themes.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain(defaultTheme.id)
  })

  describe.each(themes)('$name', (theme) => {
    it.each(['light', 'dark'] as const)('%s 下文字都看得清', (mode) => {
      const bad = pairs(theme.colors[mode])
        .map(([name, text, ground]) => ({
          name,
          text,
          ground: ground.rgb.map(Math.round).join(','),
          ratio: Number(contrast(parse(text), ground).toFixed(2)),
        }))
        .filter(({ ratio }) => ratio < 4.5)
      expect(bad).toEqual([])
    })
  })

  it('只写颜色也是一套完整主题', () => {
    expect(defaultTheme.parts).toEqual({})
    expect(defaultTheme.shape).toEqual({ card: 26, control: 18, popup: 30 })
    expect(cssVars(defaultTheme, defaultTheme.colors.light)['--radius-card']).toBe('26px')
  })
})

describe('保存的主题选择', () => {
  const fallback = { id: defaultTheme.id, mode: 'system' }

  it.each([null, '{bad', '3', '[]', 'null', '{"id":{},"mode":1}'])('%s 回到默认', (raw) => {
    expect(parseChoice(raw)).toEqual(fallback)
  })

  it('认得的部分保留', () => {
    expect(parseChoice('{"id":"gone","mode":"dark"}')).toEqual({ ...fallback, mode: 'dark' })
    expect(parseChoice('{"id":"lotus","mode":"light"}')).toEqual({ id: 'lotus', mode: 'light' })
  })
})
