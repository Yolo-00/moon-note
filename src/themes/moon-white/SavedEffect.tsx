import css from './SavedEffect.module.css'

const STARS = [
  [-97, -41, 16, 1],
  [99, -45, 9, 0.7],
  [113, 37, 12, 0.85],
  [-113, 33, 7, 0.6],
] as const

/** 浮条四周的星星依次闪一下 */
export default function Twinkle() {
  return (
    <svg viewBox="-175 -75 350 150" className={css.art}>
      {STARS.map(([x, y, size, strength], i) => (
        <g key={i} className={css.star}>
          <path
            d="M0 -1Q.12 -.12 1 0Q.12 .12 0 1Q-.12 .12 -1 0Q-.12 -.12 0 -1Z"
            transform={`translate(${x} ${y}) scale(${size})`}
            style={{ opacity: strength }}
          />
        </g>
      ))}
    </svg>
  )
}
