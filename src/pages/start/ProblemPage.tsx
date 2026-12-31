import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { EraseConfirm } from '../me/EraseConfirm'
import css from './start.module.css'

/** 浏览器存不了数据，或者本机数据已经损坏 */
export function ProblemPage({ damaged }: { damaged: boolean }) {
  const [asking, setAsking] = useState(false)
  return (
    <main className={css.page}>
      <h1>{damaged ? '本机的数据损坏了' : '这个浏览器存不了数据'}</h1>
      <p className={css.intro}>
        {damaged
          ? '数据读不出来了。先重新打开试试；还是不行，就清空这台设备，再从备份恢复。'
          : '可能是用了无痕浏览，或者设置里禁止了网站存储。换成普通窗口或另一个浏览器再打开。'}
      </p>
      <div className={css.stack}>
        <Button
          wide
          onPress={() => {
            location.reload()
          }}
        >
          重新打开
        </Button>
        {damaged && (
          <Button
            variant="soft"
            wide
            onPress={() => {
              setAsking(true)
            }}
          >
            清空并从头开始
          </Button>
        )}
      </div>
      {asking && (
        <EraseConfirm
          forgot
          onClose={() => {
            setAsking(false)
          }}
        />
      )}
    </main>
  )
}
