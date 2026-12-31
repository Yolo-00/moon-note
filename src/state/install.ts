import { useSyncExternalStore } from 'react'

interface InstallEvent extends Event {
  prompt: () => Promise<unknown>
}

const isInstallEvent = (event: Event): event is InstallEvent => 'prompt' in event

let saved: InstallEvent | null = null
const listeners = new Set<() => void>()
const notify = () => {
  listeners.forEach((listener) => {
    listener()
  })
}

/** 浏览器觉得可以安装时会通知一次，先留着，等用户点了再用 */
export function startInstall() {
  addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    if (isInstallEvent(event)) saved = event
    notify()
  })
  addEventListener('appinstalled', () => {
    saved = null
    notify()
  })
}

/** 能直接安装时返回安装的函数，否则返回 null */
export function useInstall(): (() => void) | null {
  const event = useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => saved,
  )
  if (!event) return null
  return () => {
    saved = null
    notify()
    void event.prompt()
  }
}

export type Platform = 'ios' | 'android' | 'desktop'

export function platformOf(agent: string, touchPoints: number): Platform {
  if (/iPhone|iPad|iPod/.test(agent)) return 'ios'
  // iPad 默认自称是 Mac，只能靠触摸屏分辨
  if (agent.includes('Macintosh') && touchPoints > 1) return 'ios'
  return agent.includes('Android') ? 'android' : 'desktop'
}

export const isInstalled = () =>
  matchMedia('(display-mode: standalone)').matches ||
  ('standalone' in navigator && navigator.standalone === true)
