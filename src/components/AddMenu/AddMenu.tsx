import type { ReactNode } from 'react'
import { Dialog, Modal, ModalOverlay } from 'react-aria-components'
import { useBackLayer } from '../../state/hooks'
import { useTheme } from '../../themes/store'
import { Sheet } from '../Sheet/Sheet'
import { ThemePart } from '../ThemePart/ThemePart'
import css from './AddMenu.module.css'
import { TypeGrid } from './TypeGrid'
import type { AddMenuProps } from './types'

function DefaultAddMenu({ kinds, onPick, onClose }: AddMenuProps) {
  return (
    <Sheet title="添加记录" onClose={onClose}>
      <TypeGrid kinds={kinds} value={null} onPick={onPick} />
    </Sheet>
  )
}

/** 选类型的入口，样子由当前主题决定 */
export function AddMenu(props: AddMenuProps) {
  const { theme } = useTheme()
  return <ThemePart part={theme.parts.AddMenu} standard={DefaultAddMenu} props={props} />
}

interface MenuOverlayProps {
  onClose: () => void
  children: ReactNode
}

/** 主题自己画入口时用的底：铺满屏幕，焦点不会跑出去，Esc 和返回键能关 */
export function MenuOverlay({ onClose, children }: MenuOverlayProps) {
  useBackLayer(() => {
    onClose()
    return true
  })
  return (
    <ModalOverlay
      isOpen
      className={css.overlay ?? ''}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Modal>
        <Dialog aria-label="选择要添加的类型" className={css.dialog ?? ''}>
          {children}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
