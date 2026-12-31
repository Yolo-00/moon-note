import type { ReactNode } from 'react'
import { Dialog, Heading, Modal, ModalOverlay } from 'react-aria-components'
import { useBackLayer } from '../../state/hooks'
import { Button } from '../Button/Button'
import css from './Sheet.module.css'

interface SheetProps {
  title: string
  children: ReactNode
  /** 固定在底部、始终看得见的按钮 */
  footer?: ReactNode
  closeText?: string
  /** 标题下面、不随内容滚动的提示 */
  notice?: ReactNode
  /** 返回 false 表示先不关，比如要问“还没有保存” */
  onClose: () => unknown
}

/** 手机上从底部弹出，宽屏居中。出现就是打开，关掉由外面移除 */
export function Sheet({
  title,
  children,
  footer,
  notice,
  closeText = '取消',
  onClose,
}: SheetProps) {
  useBackLayer(() => onClose() !== false)
  return (
    <ModalOverlay
      isOpen
      isDismissable
      className={css.overlay ?? ''}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >
      <Modal className={css.panel ?? ''}>
        <Dialog className={css.dialog ?? ''}>
          <div className={css.head}>
            <div className={css.grab} />
            <div className={css.title}>
              <Heading slot="title" level={2}>
                {title}
              </Heading>
              <Button variant="muted" onPress={() => void onClose()}>
                {closeText}
              </Button>
            </div>
            {notice}
          </div>
          <div className={css.body}>{children}</div>
          <div className={css.foot}>{footer}</div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}

interface ConfirmProps {
  title: string
  message: ReactNode
  /** 安全的选择在左边 */
  cancel: string
  confirm: string
  children?: ReactNode
  busy?: boolean
  onCancel: () => void
  onConfirm: () => void
  /** 按 Esc 或返回键时做什么；不写就是 onCancel */
  onDismiss?: () => void
}

export function Confirm(props: ConfirmProps) {
  const { title, message, cancel, confirm, children, busy = false } = props
  const dismiss = props.onDismiss ?? props.onCancel
  useBackLayer(() => {
    if (busy) return false
    dismiss()
    return true
  })
  return (
    <ModalOverlay
      isOpen
      isKeyboardDismissDisabled={busy}
      className={`${css.overlay} ${css.center}`}
      onOpenChange={(open) => {
        if (!open) dismiss()
      }}
    >
      <Modal className={css.panel ?? ''}>
        <Dialog role="alertdialog" className={`${css.dialog} ${css.confirm}`}>
          <Heading slot="title" level={2}>
            {title}
          </Heading>
          <p className={css.message}>{message}</p>
          {children}
          <div className={css.pair}>
            <Button variant="soft" onPress={props.onCancel} isDisabled={busy}>
              {cancel}
            </Button>
            <Button onPress={props.onConfirm} isDisabled={busy}>
              {confirm}
            </Button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
