import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '../Button/Button'
import css from './UpdatePrompt.module.css'

/** 新版本下载好后提示，点了才更新 */
export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  return (
    <div role="status">
      {needRefresh && (
        <div className={css.bar}>
          <p className={css.text}>有新版本。更新只要几秒，记录不受影响。</p>
          <div className={css.actions}>
            <Button
              variant="quiet"
              onPress={() => {
                setNeedRefresh(false)
              }}
            >
              以后再说
            </Button>
            <Button onPress={() => void updateServiceWorker(true)}>更新</Button>
          </div>
        </div>
      )}
    </div>
  )
}
