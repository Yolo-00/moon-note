import { parseDateTime } from '@internationalized/date'

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** 本地时间，精确到分钟，如 2026-12-10T22:30 */
export const isLocalDateTime = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v)) return false
  try {
    // 解析时会把 2 月 30 日这样的日期挪到合法的一天，所以要比对回去
    return parseDateTime(v).toString().startsWith(v)
  } catch {
    return false
  }
}
