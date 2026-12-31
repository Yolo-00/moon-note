import { NoteField } from '../../components/Field/Field'
import { MoodPicker } from '../../components/Pickers/Pickers'
import { TimeField } from '../../components/TimeField/TimeField'
import type { FormProps } from '../form-props'
import { MAX_NOTE } from '../types'
import { MOOD } from '.'

export function MoodForm({ form, onChange }: FormProps) {
  return (
    <>
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
      <MoodPicker
        label="心情"
        names={MOOD}
        value={form.mood === null ? null : form.mood - 1}
        onChange={(level) => {
          onChange({ mood: level === null ? null : level + 1 })
        }}
      />
      <NoteField
        label="备注"
        maxLength={MAX_NOTE}
        value={form.note}
        onChange={(note) => {
          onChange({ note })
        }}
      />
    </>
  )
}
