import type { ReactNode } from 'react'
import { Button } from 'react-aria-components'
import css from './Note.module.css'

interface NoteProps {
  children: ReactNode
  /** 出错时用 alert，读屏会马上念 */
  alert?: boolean
  action?: { label: string; onPress: () => void }
}

/** 浅色底的提示 */
export function Note({ children, alert = false, action }: NoteProps) {
  return (
    <div
      className={`${css.note} ${action ? css.withAction : ''}`}
      {...(alert ? { role: 'alert' } : {})}
    >
      <div className={css.text}>{children}</div>
      {action && (
        <Button className={css.action ?? ''} onPress={action.onPress}>
          {action.label}
        </Button>
      )}
    </div>
  )
}
