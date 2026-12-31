import { useId, type KeyboardEvent, type ReactNode } from 'react'
import css from './Tiles.module.css'
import type { LevelPickerProps } from './types'

interface TilesProps extends LevelPickerProps {
  /** 每一档上面画什么 */
  art: (index: number, selected: boolean) => ReactNode
  /** 没有底色、挨着排 */
  tight?: boolean
}

/** 一排带图的方块，主题用它画自己的选择方式；再点一次取消 */
export function Tiles({ label, names, value, onChange, art, tight = false }: TilesProps) {
  const id = useId()
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[event.key]
    if (step === undefined) return
    event.preventDefault()
    const next = ((value ?? (step > 0 ? -1 : 0)) + step + names.length) % names.length
    onChange(next)
    event.currentTarget.querySelectorAll('button')[next]?.focus()
  }
  return (
    <div>
      <div id={id} className={css.label}>
        {label}
      </div>
      <div
        role="radiogroup"
        aria-labelledby={id}
        className={`${css.group} ${tight ? css.tight : ''}`}
        onKeyDown={onKeyDown}
      >
        {names.map((name, i) => (
          <button
            key={name}
            type="button"
            role="radio"
            aria-checked={i === value}
            tabIndex={i === (value ?? 0) ? 0 : -1}
            className={css.tile}
            onClick={() => {
              onChange(i === value ? null : i)
            }}
          >
            <span className={css.art}>{art(i, i === value)}</span>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
