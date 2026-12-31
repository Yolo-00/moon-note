export const SAVE_FAILED = '没有保存成功。填的内容还在，请再试一次。'

/** 写入失败时说清楚原因；不把技术信息或内容写进去 */
export const saveProblem = (error: unknown) =>
  error instanceof DOMException && error.name === 'QuotaExceededError'
    ? '没有保存成功，设备空间不足。填的内容还在，清理一些空间后再试。'
    : SAVE_FAILED
