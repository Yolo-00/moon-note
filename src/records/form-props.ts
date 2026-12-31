import type { ReactNode } from 'react'
import type { Diary } from '../lib/diary'
import type { EntryForm } from './form'

export interface FormProps {
  form: EntryForm
  onChange: (patch: Partial<EntryForm>) => void
  diary: Diary
  /** 和日期有关的提示，经期表单放在日期下面 */
  notice?: ReactNode
}
