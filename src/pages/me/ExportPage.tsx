import { useState } from 'react'
import { Button } from '../../components/Button/Button'
import { ListCard } from '../../components/Card/Card'
import { RadioRow } from '../../components/Check/Check'
import { Note } from '../../components/Note/Note'
import type { Part } from '../../lib/backup'
import { recordCount } from '../../lib/counts'
import { useVault } from '../../state/vault'
import { exportFile } from './export-file'
import css from './me.module.css'
import { SubPage } from './SubPage'

type Kind = 'all' | 'records' | 'settings'
const PARTS_OF: Record<Kind, readonly Part[]> = {
  all: ['records', 'settings', 'draft'],
  records: ['records'],
  settings: ['settings'],
}

export function ExportPage({ onBack }: { onBack: () => void }) {
  const { items } = useVault()
  const [kind, setKind] = useState<Kind>('all')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)
  const options: readonly { id: Kind; name: string; detail: string }[] = [
    { id: 'all', name: '全部', detail: '记录、设置和没写完的草稿' },
    { id: 'records', name: '只要记录', detail: `${recordCount(items)} 条，含自定义症状` },
    { id: 'settings', name: '只要设置', detail: '主题、锁定时间、显示的类型等' },
  ]

  const run = async () => {
    setBusy(true)
    setMessage(null)
    const result = await exportFile(PARTS_OF[kind])
    setMessage(result)
    setBusy(false)
  }

  return (
    <SubPage title="导出备份" onBack={onBack}>
      <div className={css.stack}>
        <ListCard>
          {options.map((o) => (
            <RadioRow
              key={o.id}
              name="export"
              checked={o.id === kind}
              onChange={() => {
                setKind(o.id)
                setMessage(null)
              }}
            >
              {o.name}
              <div className={css.backup}>{o.detail}</div>
            </RadioRow>
          ))}
        </ListCard>
        <Button wide isDisabled={busy} onPress={() => void run()}>
          {busy ? '正在生成…' : '导出'}
        </Button>
        {message && <Note alert={message.bad}>{message.text}</Note>}
        <p className={css.hint}>文件已加密，打开要用现在的密码</p>
      </div>
    </SubPage>
  )
}
