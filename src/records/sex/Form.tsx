import { ChooseMany } from '../../components/Choice/Choice'
import { NoteField } from '../../components/Field/Field'
import { TimeField } from '../../components/TimeField/TimeField'
import type { FormProps } from '../form-props'
import { MAX_NOTE } from '../types'
import { PROTECTION } from '.'

const options = PROTECTION.map(({ id, name }) => ({ id, label: name }))

export function SexForm({ form, onChange }: FormProps) {
  return (
    <>
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
      <ChooseMany
        label="避孕措施"
        options={options}
        value={form.protection}
        onChange={(next) => {
          // “无措施”和其他的不能同时选，以刚点的那个为准
          const justNone = next.includes('none') && !form.protection.includes('none')
          onChange({
            protection: justNone
              ? ['none']
              : next.filter((id) => id !== 'none' || next.length === 1),
          })
        }}
      />
      <NoteField
        label="备注"
        placeholder="想记点什么都可以"
        maxLength={MAX_NOTE}
        value={form.note}
        onChange={(note) => {
          onChange({ note })
        }}
      />
    </>
  )
}
