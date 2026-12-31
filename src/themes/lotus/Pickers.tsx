import { Tiles } from '../../components/Pickers/Tiles'
import type { LevelPickerProps } from '../../components/Pickers/types'
import css from './Pickers.module.css'

/** 每一档开到几成，0 是花苞，1 是全开 */
const OPEN = [0, 0.19, 0.35, 0.7, 1]

const petal = (x: number, y: number, length: number) =>
  `M${x} ${y}C${x - 9} ${y - length * 0.45} ${x - 6} ${y - length} ${x} ${y - length - 2}C${x + 6} ${y - length} ${x + 9} ${y - length * 0.45} ${x} ${y}Z`

function Bloom({ open }: { open: number }) {
  const bud = open < 0.2
  const count = bud ? 3 : 6
  const base = bud ? 48 : 32
  const length = bud ? 22 : 12 + open * 15
  return (
    <svg viewBox="0 0 64 64" className={css.bloom} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <path
          key={i}
          d={petal(32, base, length)}
          transform={`rotate(${bud ? (i - 1) * (6 + open * 150) : i * 60} 32 ${base})`}
          className={css.petal}
        />
      ))}
      {bud ? (
        <path d="M32 48V60" className={css.stem} />
      ) : (
        <circle cx="32" cy="32" r={3 + open * 2} className={css.heart} />
      )}
    </svg>
  )
}

/** 心情越好，花开得越大 */
export const BloomPicker = (props: LevelPickerProps) => (
  <Tiles {...props} tight art={(i) => <Bloom open={OPEN[i] ?? 1} />} />
)

/** 经量用一滴、两滴、三滴表示 */
export const DropPicker = (props: LevelPickerProps) => (
  <Tiles
    {...props}
    art={(i) =>
      Array.from({ length: i + 1 }, (_, n) => (
        <svg key={n} viewBox="0 0 16 24" className={css.drop} aria-hidden="true">
          <path d="M8 1C2 9 1 13 1 16a7 7 0 0 0 14 0C15 13 14 9 8 1Z" />
        </svg>
      ))
    }
  />
)
