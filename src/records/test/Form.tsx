import { ChooseOptional } from '../../components/Choice/Choice'
import { levels } from '../../components/Choice/options'
import { TimeField } from '../../components/TimeField/TimeField'
import type { FormProps } from '../form-props'
import { TEST_RESULT } from '.'
import css from '../form.module.css'

export function TestForm({ form, onChange }: FormProps) {
  return (
    <>
      <TimeField
        label="时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
      <ChooseOptional
        label="试纸结果"
        options={levels(TEST_RESULT)}
        value={form.result === null ? null : String(form.result)}
        onChange={(id) => {
          onChange({ result: id === null ? null : Number(id) })
        }}
      />
      <p className={css.hint}>一天可以测多次，阳性会标在日历上</p>
    </>
  )
}
