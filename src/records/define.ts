import type { EntryForm } from './form'
import type { EntryId, FieldsOf, Live } from './types'

export type IconName =
  'drop' | 'heart' | 'symptom' | 'smile' | 'note' | 'scale' | 'thermometer' | 'strip'

/** 按编号查症状的名字 */
export type SymptomNames = (id: string) => string

/**
 * 一种记录类型。登记后，添加、查询、导入校验、“记录类型”设置都会自动支持；
 * 填写表单放在同一个文件夹的 Form.tsx
 */
export interface EntryKind<K extends EntryId> {
  kind: K
  name: string
  icon: IconName
  /** 图标底色：true 用经期色，false 用易孕期色 */
  warm: boolean
  /** 校验外部数据：只取认识的字段，不合格返回 undefined */
  parse: (raw: Record<string, unknown>) => FieldsOf[K] | undefined
  /** 填的内容转成字段；填得不对时返回要显示的提示 */
  read: (form: EntryForm) => FieldsOf[K] | string
  /** 修改时把记录放回表单 */
  fill: (record: Live<K>) => Partial<EntryForm>
  /** 列表里的一行 */
  describe: (record: Live<K>, names: SymptomNames) => { title: string; detail: string }
  /** 查询时搜哪些文字 */
  words: (record: Live<K>, names: SymptomNames) => string[]
}

export const defineEntry = <K extends EntryId>(kind: EntryKind<K>): EntryKind<K> => kind

export const withNote = (name: string, note: string) => (note ? `${name}，${note}` : name)
