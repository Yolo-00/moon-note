import { useId } from 'react'
import { Tiles } from '../../components/Pickers/Tiles'
import type { LevelPickerProps } from '../../components/Pickers/types'
import { Scrub } from '../../components/Scrub/Scrub'
import css from './Pickers.module.css'

/** 一条滑杆，上面用大字写现在是哪一档 */
export function SliderPicker({ label, names, value, onChange }: LevelPickerProps) {
  const id = useId()
  const last = names.length - 1
  const at = (i: number) => `${(i / last) * 100}%`
  const middle = Math.round(last / 2)
  const shown = value ?? middle
  return (
    <div>
      <div id={id} className={css.label}>
        {label}
      </div>
      <div className={css.current}>{value === null ? '还没选' : names[value]}</div>
      <div className={css.slider}>
        <span className={css.line} />
        {value !== null && <span className={css.fill} style={{ width: at(value) }} />}
        {names.map((name, i) => (
          <span key={name} className={css.stop} style={{ left: at(i) }} />
        ))}
        <span
          className={`${css.handle} ${value === null ? css.untouched : ''}`}
          style={{ left: at(shown) }}
        />
        <Scrub
          label={label}
          count={names.length}
          index={shown}
          valueText={value === null ? '还没选' : (names[value] ?? '')}
          onChange={onChange}
          // 触摸区域比滑杆两边各宽一点，好点到两头
          locate={(x) => Math.round(((x * 100 - 6) / 88) * last)}
          className={css.touch ?? ''}
        />
      </div>
      <div className={css.names} aria-hidden="true">
        {names.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
    </div>
  )
}

/** 经量用三个大小不同的圆点 */
export const DotPicker = (props: LevelPickerProps) => (
  <Tiles {...props} art={(i) => <span className={`${css.dot} ${css[`size${i}`]}`} />} />
)
