import type { ReactNode } from 'react'
import { Label, RadioButton, RadioField, RadioGroup } from 'react-aria-components'
import css from './Segmented.module.css'

interface Option<T extends string> {
  id: T
  label: ReactNode
}

interface SegmentedProps<T extends string> {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  /** fill 平分一行；wrap 按内容宽度换行 */
  layout?: 'fill' | 'wrap'
}

/** 几选一 */
export function Segmented<T extends string>(props: SegmentedProps<T>) {
  const { label, options, value, onChange, layout = 'fill' } = props
  return (
    <RadioGroup
      className={css.group}
      orientation="horizontal"
      value={value}
      onChange={(next) => {
        const option = options.find((o) => o.id === next)
        if (option) onChange(option.id)
      }}
    >
      <Label className={css.label}>{label}</Label>
      <div className={css[layout]}>
        {options.map((option) => (
          <RadioField key={option.id} value={option.id}>
            <RadioButton className={css.option}>{option.label}</RadioButton>
          </RadioField>
        ))}
      </div>
    </RadioGroup>
  )
}
