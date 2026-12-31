import type { ReactNode } from 'react'
import { Icon } from '../Icon/Icon'
import css from './Check.module.css'

interface CheckRowProps {
  children: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
}

/** 整行都能点的勾选框 */
export function CheckRow({ children, checked, onChange }: CheckRowProps) {
  return (
    <label className={css.row}>
      <span className={css.box}>
        <input
          type="checkbox"
          className={css.input}
          checked={checked}
          onChange={(event) => {
            onChange(event.target.checked)
          }}
        />
        {checked && <Icon name="check" size={18} />}
      </span>
      <span className={css.text}>{children}</span>
    </label>
  )
}

interface RadioRowProps {
  name: string
  children: ReactNode
  checked: boolean
  onChange: () => void
}

/** 整行都能点的单选 */
export function RadioRow({ name, children, checked, onChange }: RadioRowProps) {
  return (
    <label className={css.row}>
      <input
        type="radio"
        name={name}
        className={css.input}
        checked={checked}
        onChange={() => {
          onChange()
        }}
      />
      <span className={css.text}>{children}</span>
    </label>
  )
}
