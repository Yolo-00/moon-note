import { Button } from '../components/Button/Button'
import css from './CrashPage.module.css'

/** 出错时的页面，不显示技术信息 */
export function CrashPage() {
  return (
    <main className={css.page}>
      <h1 className={css.title}>页面出了点问题</h1>
      <p>已经保存的内容还在这台设备上，重新打开试试。</p>
      <Button
        onPress={() => {
          location.reload()
        }}
      >
        重新打开
      </Button>
    </main>
  )
}
