import css from './SavedEffect.module.css'

const PETALS = [
  [-83, -51, -30, 0.35],
  [-113, -21, 10, 0.6],
  [-105, 23, 48, 0.95],
] as const

/** 三片花瓣沿弯线飘下来 */
export default function FallingPetals() {
  return (
    <svg viewBox="-175 -75 350 150" className={css.art}>
      {PETALS.map(([x, y, turn, strength], i) => (
        <g key={i} className={css.petal}>
          <path
            d="M0 0C-12 -8 -11 -26 0 -34C11 -26 12 -8 0 0Z"
            transform={`translate(${x} ${y}) rotate(${turn})`}
            style={{ opacity: strength * 0.75 }}
          />
        </g>
      ))}
    </svg>
  )
}
