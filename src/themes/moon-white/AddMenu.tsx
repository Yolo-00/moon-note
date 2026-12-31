import { MenuOverlay } from '../../components/AddMenu/AddMenu'
import type { AddMenuProps } from '../../components/AddMenu/types'
import { Icon } from '../../components/Icon/Icon'
import css from './AddMenu.module.css'

/** 两列清单：手机上整页淡入，宽屏是居中的弹窗 */
export default function ListMenu({ kinds, onPick, onClose }: AddMenuProps) {
  return (
    <MenuOverlay onClose={onClose}>
      <div className={css.scrim} onClick={onClose} />
      <div className={css.page}>
        <div className={css.inner}>
          <div className={css.head}>
            <h2>记一笔</h2>
            <button type="button" onClick={onClose}>
              取消
            </button>
          </div>
          <div className={css.list}>
            {kinds.map((kind) => (
              <button
                key={kind.kind}
                type="button"
                onClick={() => {
                  onPick(kind.kind)
                }}
              >
                <span className={css.icon}>
                  <Icon name={kind.icon} />
                </span>
                {kind.name}
              </button>
            ))}
          </div>
        </div>
      </div>
    </MenuOverlay>
  )
}
