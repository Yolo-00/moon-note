import { parseDate, parseDateTime } from '@internationalized/date'

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

/** 本地日历日，如 2026-12-10 */
export const isLocalDate = (v: unknown): v is string => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false
  try {
    return parseDate(v).toString() === v
  } catch {
    return false
  }
}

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

export const isText = (v: unknown, max: number): v is string =>
  typeof v === 'string' && v.length <= max

export const isInt = (v: unknown, min: number, max: number): v is number =>
  Number.isInteger(v) && Number(v) >= min && Number(v) <= max

/** 有限位小数，避免存进 52.10000001 这样的数 */
export const isDecimal = (v: unknown, min: number, max: number, digits: number): v is number =>
  typeof v === 'number' && v >= min && v <= max && Number(v.toFixed(digits)) === v

/** 不重复的短文字列表 */
export const isIdList = (v: unknown, maxCount: number): v is string[] =>
  Array.isArray(v) &&
  v.length <= maxCount &&
  v.every((id) => isText(id, 80) && id !== '') &&
  new Set(v).size === v.length
