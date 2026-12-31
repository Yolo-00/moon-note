export interface Setting<T> {
  id: string
  /** 导入预览里显示的名字 */
  label: string
  defaultValue: T
  /** 认不出的内容返回 undefined，由调用方决定用默认值还是保留原值 */
  parse: (raw: unknown) => T | undefined
  /** 导入预览里显示的值；不写表示只说“有变化” */
  text?: (value: T) => string
}

export const defineSetting = <T>(setting: Setting<T>): Setting<T> => setting

export const readSetting = <T>(setting: Setting<T>, raw: unknown): T =>
  setting.parse(raw) ?? setting.defaultValue

export const settingId = (setting: { id: string }) => `setting:${setting.id}`
