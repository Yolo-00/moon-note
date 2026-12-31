import { BigNumberField } from '../../components/Field/Field'
import { TimeField } from '../../components/TimeField/TimeField'
import type { FormProps } from '../form-props'
import { isKind } from '../types'

export function TempForm({ form, onChange, diary }: FormProps) {
  const saved = diary.items.get(`temp:${form.at.slice(0, 10)}`)
  const other = isKind(saved, 'temp') && saved.id !== form.id ? saved : undefined
  return (
    <>
      <BigNumberField
        label="体温"
        unit="℃"
        placeholder="0.00"
        hint={
          other
            ? `这天已经记过 ${other.celsius.toFixed(2)} ℃，保存后会换成新的`
            : '每天一次，醒来后先量再起床'
        }
        value={form.number}
        onChange={(number) => {
          onChange({ number })
        }}
      />
      <TimeField
        label="测量时间"
        value={form.at}
        onChange={(at) => {
          onChange({ at })
        }}
      />
    </>
  )
}
