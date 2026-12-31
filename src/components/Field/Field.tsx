import type { ReactNode } from 'react'
import { Button, Input, Label, TextArea, TextField } from 'react-aria-components'
import css from './Field.module.css'

/** 备注、搜索这类内容不让浏览器检查拼写或记住，免得被发到别处 */
const PRIVATE = { autoComplete: 'off', spellCheck: 'false', autoCorrect: 'off' } as const

interface FieldButtonProps {
  label: string
  /** 名字只给读屏用 */
  hideLabel?: boolean
  value: ReactNode
  aside?: ReactNode
  onPress: () => void
}

/** 看起来像输入框、点了打开选择弹窗 */
export function FieldButton({ label, hideLabel, value, aside, onPress }: FieldButtonProps) {
  return (
    <div>
      {!hideLabel && <span className={css.label}>{label}</span>}
      <Button className={css.box ?? ''} onPress={onPress}>
        {hideLabel && <span>{label}</span>}
        {!hideLabel && <span className="hidden">{label}：</span>}
        <span className={hideLabel ? css.aside : ''}>{value}</span>
        {aside !== undefined && <span className={css.aside}>{aside}</span>}
      </Button>
    </div>
  )
}

interface TextProps {
  label: string
  value: string
  onChange: (value: string) => void
  maxLength: number
  placeholder?: string
}

export function NoteField({ rows = 3, ...props }: TextProps & { rows?: number }) {
  return (
    <TextField value={props.value} onChange={props.onChange} maxLength={props.maxLength}>
      <Label className={css.label ?? ''}>{props.label}</Label>
      <span className={`${css.box} ${css.areaBox}`}>
        <TextArea
          {...PRIVATE}
          rows={rows}
          placeholder={props.placeholder ?? '选填'}
          className={`${css.input} ${css.area}`}
        />
      </span>
    </TextField>
  )
}

export function SearchField({ icon, ...props }: TextProps & { icon: ReactNode }) {
  return (
    <TextField
      aria-label={props.label}
      type="search"
      value={props.value}
      onChange={props.onChange}
      maxLength={props.maxLength}
    >
      <span className={css.box}>
        {icon}
        <Input {...PRIVATE} placeholder={props.placeholder ?? ''} className={css.input ?? ''} />
      </span>
    </TextField>
  )
}

export function ShortField(props: TextProps) {
  return (
    <TextField value={props.value} onChange={props.onChange} maxLength={props.maxLength} autoFocus>
      <Label className={css.label ?? ''}>{props.label}</Label>
      <span className={css.box}>
        <Input {...PRIVATE} placeholder={props.placeholder ?? ''} className={css.input ?? ''} />
      </span>
    </TextField>
  )
}

interface PasswordProps {
  label: string
  value: string
  onChange: (value: string) => void
  kind: 'current' | 'new'
  autoFocus?: boolean
  icon?: ReactNode
}

export function PasswordField({
  label,
  value,
  onChange,
  kind,
  autoFocus = false,
  icon,
}: PasswordProps) {
  return (
    <TextField
      aria-label={label}
      type="password"
      value={value}
      onChange={onChange}
      autoFocus={autoFocus}
    >
      <span className={css.box}>
        <Input autoComplete={`${kind}-password`} placeholder={label} className={css.input ?? ''} />
        {icon}
      </span>
    </TextField>
  )
}

interface NumberProps {
  label: string
  value: string
  onChange: (value: string) => void
  unit: string
  placeholder: string
  hint: string
}

/** 大数字输入 */
export function BigNumberField({ label, value, onChange, unit, placeholder, hint }: NumberProps) {
  return (
    <TextField
      aria-label={`${label}，单位 ${unit}`}
      value={value}
      onChange={onChange}
      maxLength={6}
    >
      <span className={css.big}>
        <Input
          {...PRIVATE}
          inputMode="decimal"
          size={5}
          placeholder={placeholder}
          className={css.bigInput ?? ''}
        />
        <span className={css.unit}>{unit}</span>
      </span>
      <p className={css.hint}>{hint}</p>
    </TextField>
  )
}
