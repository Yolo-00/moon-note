import { hideToast, useToast } from '../../state/toast'
import { useTheme } from '../../themes/store'
import { Button } from '../Button/Button'
import { ThemePart } from '../ThemePart/ThemePart'
import css from './Toast.module.css'

/** 三圈光晕散开 */
function Halo() {
  return (
    <>
      <span className={css.halo} />
      <span className={css.halo} />
      <span className={css.halo} />
    </>
  )
}

/** 底部浮条。动画由当前主题决定，放在浮条后面，不挡操作 */
export function Toast() {
  const toast = useToast()
  const { theme } = useTheme()
  return (
    // 弹窗打开时组件库会把其他内容对读屏隐藏，这里要保留
    <div className={css.place} role="status" data-react-aria-top-layer="true">
      {toast && (
        <div key={toast.id} className={css.anchor}>
          {toast.celebrate && (
            <span className={css.effect} aria-hidden="true">
              <ThemePart part={theme.parts.SavedEffect} standard={Halo} props={{}} />
            </span>
          )}
          <div className={`${css.toast} ${toast.undo ? '' : css.plain}`}>
            {toast.text}
            {toast.undo && (
              <Button
                variant="quiet"
                onPress={() => {
                  hideToast()
                  toast.undo?.()
                }}
              >
                撤销
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
