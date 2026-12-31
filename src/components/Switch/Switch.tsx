import type { ReactNode } from 'react'
import { SwitchButton, SwitchField } from 'react-aria-components'
import css from './Switch.module.css'

interface SwitchProps {
  children: ReactNode
  /** 名字和看到的文字不一样时才写 */
  label?: string
  value: boolean
  onChange: (value: boolean) => void
}

/** 整行都能点的开关 */
export function Switch({ children, label, value, onChange }: SwitchProps) {
  return (
    <SwitchField
      isSelected={value}
      onChange={onChange}
      {...(label === undefined ? {} : { 'aria-label': label })}
    >
      <SwitchButton className={css.row ?? ''}>
        <span className={css.text}>{children}</span>
        <span className={css.track}>
          <span className={css.thumb} />
        </span>
      </SwitchButton>
    </SwitchField>
  )
}
