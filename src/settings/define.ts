export interface Setting<T> {
  id: string
  defaultValue: T
  /** 是否随备份导出 */
  exported: boolean
  /** 认不出的内容返回 undefined，由调用方决定用默认值还是保留原值 */
  parse: (raw: unknown) => T | undefined
}

export const defineSetting = <T>(setting: Setting<T>): Setting<T> => setting

export const readSetting = <T>(setting: Setting<T>, raw: unknown): T =>
  setting.parse(raw) ?? setting.defaultValue
