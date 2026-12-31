import { useMemo, useState } from 'react'
import { Hero } from '../components/Hero/Hero'
import { Segmented } from '../components/Segmented/Segmented'
import { UpdatePrompt } from '../components/UpdatePrompt/UpdatePrompt'
import { themes } from '../themes/config'
import { setTheme, useTheme } from '../themes/store'
import type { Mode } from '../themes/types'
import css from './PreviewPage.module.css'
import { normalSample, samples } from './samples'

const MODES: readonly { id: Mode; label: string }[] = [
  { id: 'light', label: '浅色' },
  { id: 'dark', label: '深色' },
  { id: 'system', label: '跟随系统' },
]

const themeOptions = themes.map(({ id, name }) => ({ id, label: name }))

/** 0.0 的样例页：看主题和首页图形，还不能记录 */
export function PreviewPage() {
  const { id, mode, theme } = useTheme()
  const [sampleId, setSampleId] = useState(normalSample.id)
  const sample = samples.find((s) => s.id === sampleId) ?? normalSample
  const view = useMemo(() => sample.view(), [sample])

  return (
    <main className={css.page}>
      <UpdatePrompt />
      <header>
        <h1 className={css.title}>月笺</h1>
        <p className={css.note}>样例页，日期和天数都是假的，现在还不能记录。</p>
      </header>
      <div className={css.columns}>
        {/* 换样例时重新开始，不保留选中的那天 */}
        <Hero key={sample.id} view={view} />
        <div className={css.stack}>
          <section className={css.card}>
            <Segmented
              label="主题"
              options={themeOptions}
              value={id}
              onChange={(next) => {
                setTheme({ id: next })
              }}
            />
            <p className={css.note}>{theme.description}</p>
            <Segmented
              label="深浅色"
              options={MODES}
              value={mode}
              onChange={(next) => {
                setTheme({ mode: next })
              }}
            />
          </section>
          <section className={css.card}>
            <Segmented
              label="看看不同情况"
              options={samples}
              value={sampleId}
              onChange={setSampleId}
              layout="wrap"
            />
          </section>
        </div>
      </div>
      <footer className={css.footer}>版本 {__APP_VERSION__}</footer>
    </main>
  )
}
