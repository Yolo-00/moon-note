import { useSyncExternalStore } from 'react'

export interface ToastMessage {
  id: number
  text: string
  undo?: () => void
  /** 保存成功时才有动画 */
  celebrate: boolean
}

const VISIBLE_MS = 5000
let current: ToastMessage | null = null
let timer = 0
let count = 0
const listeners = new Set<() => void>()

const set = (next: ToastMessage | null) => {
  clearTimeout(timer)
  current = next
  listeners.forEach((listener) => {
    listener()
  })
}

export const hideToast = () => {
  set(null)
}

export function showToast(text: string, options: { undo?: () => void; celebrate?: boolean } = {}) {
  count += 1
  set({
    id: count,
    text,
    celebrate: options.celebrate ?? false,
    ...(options.undo ? { undo: options.undo } : {}),
  })
  timer = window.setTimeout(hideToast, VISIBLE_MS)
}

export const useToast = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    () => current,
  )
