import { useId, type ReactNode } from 'react'
import { ToggleButton, ToggleButtonGroup } from 'react-aria-components'
import css from './Choice.module.css'
import type { Option } from './options'

interface BaseProps<T extends string> {
  label: string
  /** 名字只给读屏用，不显示 */
  hideLabel?: boolean
  options: readonly Option<T>[]
  /** segments 平分一行；chips 按内容换行 */
  look?: 'segments' | 'chips'
  /** 放在最后的按钮，比如“＋ 自定义” */
  extra?: ReactNode
}

interface GroupProps<T extends string> extends BaseProps<T> {
  mode: 'single' | 'multiple'
  required: boolean
  selected: readonly T[]
  onSelect: (ids: T[]) => void
}

function Group<T extends string>(props: GroupProps<T>) {
  const { label, hideLabel, options, look = 'segments', mode, required, selected, onSelect } = props
  const labelId = useId()
  return (
    <div>
      {!hideLabel && (
        <span id={labelId} className={css.label}>
          {label}
        </span>
      )}
      <ToggleButtonGroup
        {...(hideLabel ? { 'aria-label': label } : { 'aria-labelledby': labelId })}
        className={css[look] ?? ''}
        selectionMode={mode}
        disallowEmptySelection={required}
        selectedKeys={selected}
        onSelectionChange={(keys) => {
          onSelect(options.filter((o) => keys.has(o.id)).map((o) => o.id))
        }}
      >
        {options.map((option) => (
          <ToggleButton key={option.id} id={option.id} className={css.option ?? ''}>
            {option.label}
          </ToggleButton>
        ))}
        {props.extra}
      </ToggleButtonGroup>
    </div>
  )
}

interface OneProps<T extends string> extends BaseProps<T> {
  value: T
  onChange: (value: T) => void
}

/** 几选一，总有一个选中 */
export function ChooseOne<T extends string>({ value, onChange, ...props }: OneProps<T>) {
  return (
    <Group
      {...props}
      mode="single"
      required
      selected={[value]}
      onSelect={([id]) => {
        if (id !== undefined) onChange(id)
      }}
    />
  )
}

interface OptionalProps<T extends string> extends BaseProps<T> {
  value: T | null
  onChange: (value: T | null) => void
}

/** 几选一，可以不选；再点一次取消 */
export function ChooseOptional<T extends string>({ value, onChange, ...props }: OptionalProps<T>) {
  return (
    <Group
      {...props}
      mode="single"
      required={false}
      selected={value === null ? [] : [value]}
      onSelect={([id]) => {
        onChange(id ?? null)
      }}
    />
  )
}

interface ManyProps<T extends string> extends BaseProps<T> {
  value: readonly T[]
  onChange: (value: T[]) => void
}

/** 可多选 */
export function ChooseMany<T extends string>({ value, onChange, ...props }: ManyProps<T>) {
  return (
    <Group
      {...props}
      look="chips"
      mode="multiple"
      required={false}
      selected={value}
      onSelect={onChange}
    />
  )
}
