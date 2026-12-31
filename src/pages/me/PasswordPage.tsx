import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { PasswordField } from '../../components/Field/Field'
import { Note } from '../../components/Note/Note'
import { passwordProblem } from '../../lib/crypto'
import { showToast } from '../../state/toast'
import { changePassword, WrongPassword } from '../../state/vault'
import css from './me.module.css'
import { SubPage } from './SubPage'

export function PasswordPage({ onBack }: { onBack: () => void }) {
  const [old, setOld] = useState('')
  const [next, setNext] = useState('')
  const [again, setAgain] = useState('')
  const [problem, setProblem] = useState<{ at: 'old' | 'next' | 'again'; text: string } | null>(
    null,
  )
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (busy) return
    const weak = passwordProblem(next)
    if (weak !== null) {
      setProblem({ at: 'next', text: weak })
      return
    }
    if (next !== again) {
      setProblem({ at: 'again', text: '两次输入的不一样，请再输一次。' })
      return
    }
    setProblem(null)
    setBusy(true)
    try {
      await changePassword(old, next)
      showToast('密码已修改，建议导出一份新的备份')
      onBack()
    } catch (error) {
      setBusy(false)
      setProblem(
        error instanceof WrongPassword
          ? { at: 'old', text: '现在的密码不对，请再试一次。' }
          : { at: 'again', text: '密码没有改，数据没有变化，请再试一次。' },
      )
    }
  }
  const show = (at: 'old' | 'next' | 'again') =>
    problem?.at === at && <Note alert>{problem.text}</Note>

  return (
    <SubPage
      title="修改密码"
      onBack={() => {
        if (busy) return false
        onBack()
        return true
      }}
    >
      <form
        className={css.stack}
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <PasswordField label="现在的密码" kind="current" value={old} onChange={setOld} />
        {show('old')}
        <PasswordField label="新密码" kind="new" value={next} onChange={setNext} />
        {show('next') || <p className={css.hintLeft}>至少 8 位，不能全是数字</p>}
        <PasswordField label="再输入一次新密码" kind="new" value={again} onChange={setAgain} />
        {show('again')}
        <p className={css.hintLeft}>
          之前导出的备份仍然要用旧密码打开。改完后建议马上导出一份新的。
        </p>
        <Button type="submit" wide isDisabled={busy}>
          {busy ? '正在重新加密，请不要关闭' : '修改密码'}
        </Button>
      </form>
    </SubPage>
  )
}
