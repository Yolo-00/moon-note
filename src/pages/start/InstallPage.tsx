import { Button } from '../../components/Button/Button'
import { Card } from '../../components/Card/Card'
import { useInstall, type Platform } from '../../state/install'
import css from './start.module.css'

const Steps = ({ items }: { items: readonly (readonly [string, string])[] }) => (
  <ol className={css.steps}>
    {items.map(([title, detail]) => (
      <li key={title}>
        {title}
        <small>{detail}</small>
      </li>
    ))}
  </ol>
)

const IOS = [
  ['点浏览器的分享按钮', '方框里有个向上箭头的图标'],
  ['选“添加到主屏幕”', '往下滑一点就能看到'],
  ['从桌面图标打开月笺', '以后都从这里进'],
] as const
const ANDROID = [
  ['点浏览器右上角的菜单', '三个点的图标'],
  ['选“安装应用”或“添加到主屏幕”', '不同浏览器名字不一样'],
  ['在微信里打开的，先换到浏览器', '微信里不能安装'],
] as const

interface InstallPageProps {
  platform: Exclude<Platform, 'desktop'>
  onSkip: () => void
}

export function InstallPage({ platform, onSkip }: InstallPageProps) {
  const install = useInstall()
  if (platform === 'ios') {
    return (
      <main className={`${css.page} ${css.top}`}>
        <h1>先添加到主屏幕</h1>
        <p className={css.intro}>
          这样打开更快，数据也更不容易被系统清掉。请先添加，再开始记录：Safari
          里记的内容不会带到主屏幕。
        </p>
        <Card>
          <Steps items={IOS} />
        </Card>
        <Button variant="muted" onPress={onSkip}>
          先在浏览器里试试
        </Button>
      </main>
    )
  }
  return (
    <main className={`${css.page} ${css.top}`}>
      <h1>安装到桌面</h1>
      <p className={css.intro}>安装后全屏打开，断网也能用，不需要应用商店。</p>
      <div className={css.stack}>
        {install && (
          <Button wide onPress={install}>
            安装月笺
          </Button>
        )}
        <Card title={install ? '没有反应？' : '这样安装'}>
          <Steps items={ANDROID} />
        </Card>
        <Button variant="muted" onPress={onSkip}>
          先不安装
        </Button>
      </div>
    </main>
  )
}
