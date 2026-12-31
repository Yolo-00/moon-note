/**
 * 手机的返回键：先关最上面一层（弹窗或二级页面），都关了才退出。
 * 历史里只放空的状态，不放任何内容，所以锁定后按返回也看不到之前的页面。
 */
interface Layer {
  /** 返回 false 表示先不关，比如要问“还没有保存” */
  onBack: () => boolean
  popped: boolean
}

const layers: Layer[] = []
let toRemove = 0
let ignoreNext = 0

const flush = () => {
  if (toRemove === 0) return
  const count = toRemove
  toRemove = 0
  ignoreNext += 1
  history.go(-count)
}

export function pushLayer(onBack: () => boolean): () => void {
  const layer: Layer = { onBack, popped: false }
  layers.push(layer)
  // 刚关掉一层又开一层时，直接沿用那条历史
  if (toRemove > 0) toRemove -= 1
  else history.pushState(null, '')
  return () => {
    const index = layers.indexOf(layer)
    if (index >= 0) layers.splice(index, 1)
    if (layer.popped) return
    toRemove += 1
    queueMicrotask(flush)
  }
}

export function startBackButton() {
  addEventListener('popstate', () => {
    if (ignoreNext > 0) {
      ignoreNext -= 1
      return
    }
    const top = layers.at(-1)
    if (!top) return
    top.popped = true
    if (top.onBack()) return
    top.popped = false
    history.pushState(null, '')
  })
}
