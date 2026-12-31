import { autoLockSetting } from '../settings/registry'
import { getSetting } from './hooks'
import { hideToast } from './toast'
import { getVault, lock } from './vault'

const MINUTE = 60_000
let hiddenAt: number | null = null
let timer = 0

/** 锁定：密钥、记录和提示都清掉 */
export function lockNow() {
  lock()
  hideToast()
}

const limit = () => getSetting(autoLockSetting) * MINUTE

/** 切到后台马上遮住；离开太久就锁定 */
export function startGuard() {
  document.addEventListener('visibilitychange', () => {
    const root = document.documentElement
    if (document.hidden) {
      root.dataset.covered = ''
      if (getVault().phase !== 'open') return
      hiddenAt = Date.now()
      timer = window.setTimeout(lockNow, limit())
      return
    }
    clearTimeout(timer)
    // 后台的计时可能被系统暂停，回来时再按时间算一次
    if (hiddenAt !== null && Date.now() - hiddenAt >= limit()) lockNow()
    hiddenAt = null
    delete root.dataset.covered
  })
}
