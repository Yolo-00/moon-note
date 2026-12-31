import { lazy, useState, type ComponentType } from 'react'

/** 用到才加载的部件，可以提前取好 */
export type PartOf<P extends object> = ComponentType<P> & { preload: () => void }

/**
 * 登记主题的一个部件。
 *
 * 提前取好的直接显示；还没取到时才等。React 自带的 lazy 每次第一次显示都要等，
 * 中间会空白 0.3 秒，点“添加记录”时很明显。
 */
export function part<P extends object>(load: () => Promise<ComponentType<P>>): PartOf<P> {
  let ready: ComponentType<P> | null = null
  const fetchPart = async () => {
    const loaded = await load()
    ready = loaded
    return { default: loaded }
  }
  const Waiting = lazy(fetchPart) as ComponentType<P> // lazy 的类型对不上泛型属性，用法一样
  function Part(props: P) {
    // 显示期间不换，免得取到后又重新开始
    const [Now] = useState<ComponentType<P>>(() => ready ?? Waiting)
    return <Now {...props} />
  }
  Part.preload = () => {
    // 取不到先不管，真正显示时会再取，还不行就换回默认部件
    if (!ready) fetchPart().catch(() => undefined)
  }
  return Part
}
