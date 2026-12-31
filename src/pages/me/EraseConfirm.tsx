import { useState } from 'react'
import { PasswordField } from '../../components/Field/Field'
import { Note } from '../../components/Note/Note'
import { Confirm } from '../../components/Sheet/Sheet'
import { recordCount } from '../../lib/counts'
import { eraseVault, useVault, WrongPassword } from '../../state/vault'
import { resetTheme } from '../../themes/store'
import css from './me.module.css'

/** 清空全部数据。忘记密码时不要求输入密码 */
export function EraseConfirm({
  forgot = false,
  onClose,
}: {
  forgot?: boolean
  onClose: () => void
}) {
  const { items } = useVault()
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const erase = async () => {
    if (!forgot && password === '') {
      setProblem('请先输入密码。')
      return
    }
    setBusy(true)
    try {
      await eraseVault(forgot ? null : password)
      resetTheme()
    } catch (error) {
      setBusy(false)
      setProblem(
        error instanceof WrongPassword ? '密码不对，数据没有变化。' : '没有清空成功，请再试一次。',
      )
    }
  }

  return (
    <Confirm
      title="清空全部数据？"
      message={`这台设备上的${forgot ? '全部' : ` ${recordCount(items)} 条`}记录和设置都会删除，不能恢复。已经导出的备份文件不受影响。`}
      cancel="取消"
      confirm={busy ? '正在清空…' : '清空'}
      busy={busy}
      onCancel={onClose}
      onConfirm={() => void erase()}
    >
      <div className={css.stack}>
        <span />
        {!forgot && (
          <PasswordField
            label="输入密码确认"
            kind="current"
            value={password}
            onChange={(next) => {
              setPassword(next)
              setProblem('')
            }}
          />
        )}
        {problem && <Note alert>{problem}</Note>}
      </div>
    </Confirm>
  )
}
