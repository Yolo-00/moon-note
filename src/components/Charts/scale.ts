const STEPS = [0.1, 0.2, 0.4, 0.5, 1, 2, 5, 10, 20, 50]
const LINES = 4

/** 纵轴只取数据附近的范围，刻度是好读的整数或半数 */
export function scaleOf(values: readonly number[], minSpan: number) {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const pad = Math.max(0, minSpan - (max - min)) / 2
  const step = STEPS.find((s) => (max - min + pad * 2) / s <= LINES) ?? 100
  const first = Math.floor((min - pad) / step + 1e-6)
  const last = Math.max(first + 1, Math.ceil((max + pad) / step - 1e-6))
  // 用整数乘出来再取整，避免 36.400000001 这样的刻度
  const tick = (n: number) => Number((n * step).toFixed(2))
  return {
    low: tick(first),
    high: tick(last),
    ticks: Array.from({ length: last - first + 1 }, (_, i) => tick(first + i)),
    digits: 1,
  }
}
