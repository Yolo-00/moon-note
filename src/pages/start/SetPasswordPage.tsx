import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { PasswordField } from '../../components/Field/Field'
import { PlainHero } from '../../components/Hero/Hero'
import { Note } from '../../components/Note/Note'
import { passwordProblem } from '../../lib/crypto'
import css from './start.module.css'

interface SetPasswordPageProps {
  onCreate: (password: string) => Promise<void>
  onRestore: () => void
}

export function SetPasswordPage({ onCreate, onRestore }: SetPasswordPageProps) {
  const [password, setPassword] = useState('')
  const [again, setAgain] = useState('')
  const [problem, setProblem] = useState<{ at: 'first' | 'again'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  const save = async () => {
    if (busy) return
    const weak = passwordProblem(password)
    if (weak !== null) {
      setProblem({ at: 'first', text: weak })
      return
    }
    if (password !== again) {
      setProblem({ at: 'again', text: '两次输入的不一样，请再输一次。' })
      return
    }
    setProblem(null)
    setBusy(true)
    try {
      await onCreate(password)
    } catch {
      setBusy(false)
      setProblem({ at: 'again', text: '没有设置成功，请再试一次。' })
    }
  }

  return (
    <main className={css.page}>
      <div className={css.hero}>
        <PlainHero title="月笺" text="只存在你自己的设备里" />
      </div>
      <h1 className="hidden">设置密码</h1>
      <form
        className={css.stack}
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        <PasswordField
          label="设置密码"
          kind="new"
          value={password}
          onChange={(next) => {
            setPassword(next)
            setProblem(null)
          }}
        />
        {problem?.at === 'first' ? (
          <Note alert>{problem.text}</Note>
        ) : (
          <p className={css.hint}>至少 8 位，不能全是数字。可以用几个词连起来，好记又难猜。</p>
        )}
        <PasswordField
          label="再输入一次"
          kind="new"
          value={again}
          onChange={(next) => {
            setAgain(next)
            setProblem(null)
          }}
        />
        {problem?.at === 'again' && <Note alert>{problem.text}</Note>}
        <Note>忘记密码就无法找回数据，请记牢。</Note>
        <Button type="submit" wide isDisabled={busy}>
          {busy ? '正在准备…' : '开始使用'}
        </Button>
        <Button variant="muted" onPress={onRestore}>
          换了新设备？从备份恢复
        </Button>
      </form>
    </main>
  )
}
