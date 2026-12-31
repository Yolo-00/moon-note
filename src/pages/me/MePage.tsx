import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Card, LinkRow, ListCard } from '../../components/Card/Card'
import { RadioRow } from '../../components/Check/Check'
import { PageHead } from '../../components/PageHead/PageHead'
import { Sheet } from '../../components/Sheet/Sheet'
import { daysSince } from '../../lib/reminder'
import { entryList } from '../../records/registry'
import { autoLockSetting, hiddenKindsSetting, LOCK_MINUTES } from '../../settings/registry'
import { lockNow } from '../../state/guard'
import { saveSetting, useDiary, useSetting } from '../../state/hooks'
import { useInstall } from '../../state/install'
import { SAVE_FAILED } from '../../state/problems'
import { showToast } from '../../state/toast'
import { useVault } from '../../state/vault'
import { themes } from '../../themes/config'
import { usePalette, useTheme } from '../../themes/store'
import type { Theme } from '../../themes/types'
import { EraseConfirm } from './EraseConfirm'
import { ModeChoice } from './ModeChoice'
import css from './me.module.css'

export type SubName =
  'export' | 'import' | 'types' | 'symptoms' | 'pause' | 'report' | 'password' | { theme: string }

export function MePage({ onOpen }: { onOpen: (page: SubName) => void }) {
  const diary = useDiary()
  const { backupAt } = useVault()
  const { theme } = useTheme()
  const hidden = useSetting(hiddenKindsSetting)
  const minutes = useSetting(autoLockSetting)
  const install = useInstall()
  const [asking, setAsking] = useState<'lock' | 'erase' | null>(null)
  const [now] = useState(() => Date.now())
  const days = backupAt === null ? null : daysSince(backupAt, now)
  const { pause } = diary.forecast

  return (
    <>
      <PageHead title="我的" />
      <div className={css.columns}>
        <div className={css.stack}>
          <Card title="备份">
            <span className={css.backup}>
              {days === null
                ? '还没有备份过。'
                : days === 0
                  ? '今天备份过。'
                  : `上次备份是 ${days} 天前。`}
              数据只在这台设备上，记得定期导出。
            </span>
            <div className={css.pair}>
              <Button
                onPress={() => {
                  onOpen('export')
                }}
              >
                导出备份
              </Button>
              <Button
                variant="tinted"
                onPress={() => {
                  onOpen('import')
                }}
              >
                导入备份
              </Button>
            </div>
          </Card>
          <Card title="主题">
            <div className={css.swatches}>
              {themes.map((t) => (
                <Swatch
                  key={t.id}
                  theme={t}
                  current={t.id === theme.id}
                  onPress={() => {
                    onOpen({ theme: t.id })
                  }}
                />
              ))}
            </div>
            <ModeChoice />
          </Card>
        </div>
        <div className={css.stack}>
          <ListCard>
            <LinkRow
              label="记录类型"
              value={`已显示 ${entryList.length - hidden.length} 种`}
              onPress={() => {
                onOpen('types')
              }}
            />
            <LinkRow
              label="自定义症状"
              value={`${diary.symptoms.length} 项`}
              onPress={() => {
                onOpen('symptoms')
              }}
            />
            <LinkRow
              label="暂停预测"
              value={pause ? '正在暂停' : '未暂停'}
              onPress={() => {
                onOpen('pause')
              }}
            />
            <LinkRow
              label="给医生看的汇总"
              onPress={() => {
                onOpen('report')
              }}
            />
          </ListCard>
          <ListCard>
            <LinkRow
              label="修改密码"
              onPress={() => {
                onOpen('password')
              }}
            />
            <LinkRow
              label="自动锁定"
              value={`离开 ${minutes} 分钟后`}
              onPress={() => {
                setAsking('lock')
              }}
            />
            <LinkRow label="现在锁定" onPress={lockNow} />
            {install && <LinkRow label="安装到桌面" onPress={install} />}
          </ListCard>
          <ListCard>
            <LinkRow
              label="清空全部数据"
              value="需要再次输入密码"
              onPress={() => {
                setAsking('erase')
              }}
            />
          </ListCard>
          <div>
            <p className={css.hint}>预测只按历史记录估算，不能用来避孕，也不能代替医生的诊断</p>
            <p className={css.hint}>月笺 {__APP_VERSION__}</p>
          </div>
        </div>
      </div>
      {asking === 'lock' && (
        <Sheet
          title="自动锁定"
          closeText="关闭"
          onClose={() => {
            setAsking(null)
          }}
        >
          {LOCK_MINUTES.map((m) => (
            <RadioRow
              key={m}
              name="lock"
              checked={m === minutes}
              onChange={() => {
                saveSetting(autoLockSetting, m).catch(() => {
                  showToast(SAVE_FAILED)
                })
              }}
            >
              离开 {m} 分钟后
            </RadioRow>
          ))}
        </Sheet>
      )}
      {asking === 'erase' && (
        <EraseConfirm
          onClose={() => {
            setAsking(null)
          }}
        />
      )}
    </>
  )
}

interface SwatchProps {
  theme: Theme
  current: boolean
  onPress: () => void
}

function Swatch({ theme, current, onPress }: SwatchProps) {
  const { period, ovulation } = usePalette(theme)
  return (
    <button type="button" aria-current={current || undefined} onClick={onPress}>
      <i style={{ background: `linear-gradient(150deg, ${period}, ${ovulation})` }} />
      {theme.name}
    </button>
  )
}
