import { NoteField } from '../../components/Field/Field'
import { TimeField } from '../../components/TimeField/TimeField'
import type { FormProps } from '../form-props'
import { MAX_TEXT } from '../types'

export function NoteForm({ form, onChange }: FormProps) {
  return (
    <>
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
      <NoteField
        label="内容"
        placeholder="写下今天的事"
        rows={6}
        maxLength={MAX_TEXT}
        value={form.text}
        onChange={(text) => {
          onChange({ text })
        }}
      />
    </>
  )
}
