import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ThemePreview } from '../../components/ThemePreview/ThemePreview'
import { showToast } from '../../state/toast'
import { chooseTheme } from '../../state/theme-sync'
import { themes } from '../../themes/config'
import { useTheme } from '../../themes/store'
import { ModeChoice } from './ModeChoice'
import css from './me.module.css'
import { SubPage } from './SubPage'

export function ThemePage({ initial, onBack }: { initial: string; onBack: () => void }) {
  const { theme } = useTheme()
  const [picked, setPicked] = useState(initial)
  const target = themes.find((t) => t.id === picked) ?? theme
  const using = target.id === theme.id
  return (
    <SubPage title="主题" onBack={onBack}>
      <div className={css.stack}>
        <div className={css.previews}>
          {themes.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-pressed={t.id === target.id}
              onClick={() => {
                setPicked(t.id)
              }}
            >
              <span className={css.frame}>
                <ThemePreview theme={t} />
              </span>
              {t.name}
              <small>{t.id === theme.id ? '使用中' : t.id === target.id ? '预览中' : ''}</small>
            </button>
          ))}
        </div>
        <p className={css.hint}>
          {target.name}：{target.description}
        </p>
        <ModeChoice />
        <Button
          wide
          isDisabled={using}
          onPress={() => {
            chooseTheme({ id: target.id }).then(
              () => {
                showToast(`已换成${target.name}`)
              },
              () => {
                showToast('已换好，但没有存住，下次打开会变回来')
              },
            )
          }}
        >
          {using ? `正在使用${target.name}` : `使用${target.name}`}
        </Button>
      </div>
    </SubPage>
  )
}
