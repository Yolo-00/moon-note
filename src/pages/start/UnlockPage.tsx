import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Card } from '../../components/Card/Card'
import { PasswordField } from '../../components/Field/Field'
import { PlainHero } from '../../components/Hero/Hero'
import { Icon } from '../../components/Icon/Icon'
import { Note } from '../../components/Note/Note'
import { unlock, WrongPassword } from '../../state/vault'
import { EraseConfirm } from '../me/EraseConfirm'
import css from './start.module.css'

/** 锁定页，不显示任何周期信息 */
export function UnlockPage() {
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [forgot, setForgot] = useState(false)

  const open = async () => {
    if (busy) return
    if (password === '') {
      setProblem('请先输入密码。')
      return
    }
    setBusy(true)
    setProblem('')
    try {
      await unlock(password)
    } catch (error) {
      setProblem(
        error instanceof WrongPassword ? '密码不对，请再试一次。' : '没有打开，请再试一次。',
      )
      setBusy(false)
    }
  }

  if (forgot) {
    return (
      <ForgotPage
        onBack={() => {
          setForgot(false)
        }}
      />
    )
  }
  return (
    <main className={css.page}>
      <div className={css.hero}>
        <PlainHero title="月笺" text="欢迎回来" />
      </div>
      <h1 className="hidden">解锁月笺</h1>
      <form
        className={css.stack}
        onSubmit={(event) => {
          event.preventDefault()
          void open()
        }}
      >
        <PasswordField
          label="密码"
          kind="current"
          autoFocus
          icon={
            <span className={css.icon}>
              <Icon name="lock" />
            </span>
          }
          value={password}
          onChange={(next) => {
            setPassword(next)
            setProblem('')
          }}
        />
        {problem && <Note alert>{problem}</Note>}
        <Button type="submit" wide isDisabled={busy}>
          {busy ? '正在打开…' : '打开'}
        </Button>
        <Button
          variant="muted"
          onPress={() => {
            setForgot(true)
          }}
        >
          忘记密码
        </Button>
      </form>
    </main>
  )
}

function ForgotPage({ onBack }: { onBack: () => void }) {
  const [asking, setAsking] = useState(false)
  return (
    <main className={`${css.page} ${css.top}`}>
      <h1>忘记密码</h1>
      <p className={css.intro}>数据是用你的密码加密的，没有人能找回密码。你可以：</p>
      <div className={css.stack}>
        <Card title="再想一想">
          <p className={css.text}>密码不会因为输错次数多而失效，可以多试几次。</p>
          <Button wide onPress={onBack}>
            回去再试
          </Button>
        </Card>
        <Card title="用备份重新开始">
          <p className={css.text}>先清空这台设备，再导入一份还记得密码的备份。</p>
          <Button
            variant="soft"
            wide
            onPress={() => {
              setAsking(true)
            }}
          >
            清空并从头开始
          </Button>
        </Card>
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
