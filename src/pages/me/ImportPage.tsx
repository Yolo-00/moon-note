import { useMemo, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Card, InfoRow, ListCard } from '../../components/Card/Card'
import { CheckRow } from '../../components/Check/Check'
import { ChooseOne } from '../../components/Choice/Choice'
import { PasswordField } from '../../components/Field/Field'
import { FilePick } from '../../components/FilePick/FilePick'
import { Note } from '../../components/Note/Note'
import { Confirm } from '../../components/Sheet/Sheet'
import {
  BackupError,
  MAX_FILE_BYTES,
  openBackup,
  parseBackupFile,
  PROBLEM_TEXT,
  type BackupContent,
  type BackupFile,
} from '../../lib/backup'
import { recordCount } from '../../lib/counts'
import { rangeText } from '../../lib/dates'
import { planImport, type ImportChoice, type ImportPlan } from '../../lib/import-plan'
import type { Items } from '../../records/types'
import { getVault, useVault } from '../../state/vault'
import { exportFile } from './export-file'
import css from './me.module.css'
import { SubPage } from './SubPage'

const MODES = [
  { id: 'merge', label: '合并' },
  { id: 'cover', label: '覆盖' },
] as const
const MODE_TEXT = {
  merge: '合并会保留两边的记录，同一条取最后修改的。',
  cover: '覆盖会把本机的内容换成备份里的，不能恢复。',
}

const problemText = (error: unknown) =>
  error instanceof BackupError ? PROBLEM_TEXT[error.problem] : '这个文件打不开，请换一个文件再试。'

const sizeText = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`

interface Picked {
  name: string
  size: string
  file: BackupFile
}

interface ImportPageProps {
  /** 新设备上恢复：没有本机数据，直接沿用备份的密码 */
  restoring?: boolean
  /** 写入算好的结果 */
  onImport: (
    build: (items: Items) => Items,
    content: BackupContent,
    password: string,
  ) => Promise<void>
  onBack: () => void
}

/** 导入备份：选文件、输密码、看变化、确认 */
export function ImportPage({ restoring = false, onImport, onBack }: ImportPageProps) {
  const [picked, setPicked] = useState<Picked | null>(null)
  const [password, setPassword] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)
  const [content, setContent] = useState<BackupContent | null>(null)

  const pick = async (file: File) => {
    setProblem('')
    setPicked(null)
    setPassword('')
    try {
      if (file.size > MAX_FILE_BYTES) throw new BackupError('too-big')
      const parsed = parseBackupFile(await file.text())
      setPicked({ name: file.name, size: sizeText(file.size), file: parsed })
    } catch (error) {
      setProblem(problemText(error))
    }
  }

  const open = async () => {
    if (!picked || busy) return
    setBusy(true)
    setProblem('')
    try {
      setContent(await openBackup(picked.file, password, Date.now()))
    } catch (error) {
      setProblem(problemText(error))
    }
    setBusy(false)
  }

  return (
    <SubPage
      title={restoring ? '从备份恢复' : '导入备份'}
      wide={content !== null}
      onBack={() => {
        if (busy) return false
        onBack()
        return true
      }}
    >
      {content && picked ? (
        <Preview
          picked={picked}
          content={content}
          restoring={restoring}
          busy={busy}
          problem={problem}
          onConfirm={(build) => {
            setBusy(true)
            setProblem('')
            onImport(build, content, password).catch(() => {
              setBusy(false)
              setProblem('没有导入成功，本机数据没有变化。请再试一次。')
            })
          }}
        />
      ) : (
        <form
          className={css.stack}
          onSubmit={(event) => {
            event.preventDefault()
            void open()
          }}
        >
          {picked ? (
            <>
              <Card>
                <InfoRow icon="file" title={picked.name} detail={`已选择，${picked.size}`} />
                <FilePick label="换一个文件" variant="muted" onPick={(file) => void pick(file)} />
              </Card>
              <div className={css.label}>备份的密码</div>
              <PasswordField
                label="备份的密码"
                kind="current"
                value={password}
                onChange={(next) => {
                  setPassword(next)
                  setProblem('')
                }}
              />
              {problem ? (
                <Note alert>{problem}</Note>
              ) : (
                <p className={css.hintLeft}>
                  是导出那时用的密码。如果后来改过密码，这里要填旧的。
                  {restoring && '恢复后，用这个密码打开月笺。'}
                </p>
              )}
              <Button type="submit" wide isDisabled={busy || password === ''}>
                {busy ? '正在打开…' : problem ? '再试一次' : '下一步'}
              </Button>
            </>
          ) : (
            <>
              <p className={css.text}>
                选一份月笺导出的备份，名字像 moon-note-backup-2026-12-09.json。
              </p>
              {problem && <Note alert>{problem}</Note>}
              <FilePick label="选择备份文件" onPick={(file) => void pick(file)} />
            </>
          )}
        </form>
      )}
    </SubPage>
  )
}

interface PreviewProps {
  picked: Picked
  content: BackupContent
  restoring: boolean
  busy: boolean
  problem: string
  onConfirm: (build: (items: Items) => Items) => void
}

function Preview({ picked, content, restoring, busy, problem, onConfirm }: PreviewProps) {
  const { items } = useVault()
  const [choice, setChoice] = useState<ImportChoice>({
    mode: 'merge',
    records: true,
    settings: true,
  })
  const [asking, setAsking] = useState(false)
  const [now] = useState(() => Date.now())
  const plan = useMemo(() => planImport(items, content, choice, now), [items, content, choice, now])
  const has = {
    records: content.contains.includes('records'),
    settings: content.contains.includes('settings'),
  }
  const total = recordCount(new Map(content.records.map((r) => [r.id, r])))
  const nothing = !(choice.records && has.records) && !(choice.settings && has.settings)

  const confirm = () => {
    onConfirm((latest) => planImport(latest, content, choice, Date.now()).items)
  }
  const set = (patch: Partial<ImportChoice>) => {
    setChoice({ ...choice, ...patch })
  }

  return (
    <div className={css.columns}>
      <div className={css.stack}>
        <Card>
          <InfoRow
            icon="file"
            title={picked.name}
            detail={has.records ? `密码正确，共 ${total} 条记录` : '密码正确，只有设置'}
          />
        </Card>
        {!restoring && (
          <Card title="怎么导入">
            <div className={css.before} />
            <ChooseOne
              label="怎么导入"
              hideLabel
              options={MODES}
              value={choice.mode}
              onChange={(mode) => {
                set({ mode })
              }}
            />
            <p className={css.backup}>{MODE_TEXT[choice.mode]}</p>
          </Card>
        )}
        {content.fromFuture && <Note>备份里有未来的修改时间，请检查两台设备的时间。</Note>}
        {content.skippedSettings && <Note>备份里有这个版本没有的主题或设置，会用默认的。</Note>}
      </div>
      <div className={css.stack}>
        <Changes plan={plan} choice={choice} has={has} onChange={set} />
        <Overlaps plan={plan} />
        {problem && <Note alert>{problem}</Note>}
        <Button
          wide
          isDisabled={busy || nothing}
          onPress={() => {
            if (choice.mode === 'cover') setAsking(true)
            else confirm()
          }}
        >
          {busy ? '正在导入…' : '确认导入'}
        </Button>
        <p className={css.hint}>点确认之前，不会改动任何数据</p>
      </div>
      {asking && (
        <CoverConfirm
          records={choice.records && has.records}
          total={total}
          onCancel={() => {
            setAsking(false)
          }}
          onConfirm={() => {
            setAsking(false)
            confirm()
          }}
        />
      )}
    </div>
  )
}

interface ChangesProps {
  plan: ImportPlan
  choice: ImportChoice
  has: { records: boolean; settings: boolean }
  onChange: (patch: Partial<ImportChoice>) => void
}

function Changes({ plan, choice, has, onChange }: ChangesProps) {
  const { settingChanges } = plan
  const counts = [
    ['新增', plan.added],
    ['更新', plan.updated],
    ['删除', plan.deleted],
  ] as const
  return (
    <ListCard>
      {has.records && (
        <div>
          <CheckRow
            checked={choice.records}
            onChange={(records) => {
              onChange({ records })
            }}
          >
            记录
          </CheckRow>
          <div className={css.counts}>
            {counts.map(([name, count]) => (
              <div key={name}>
                <strong>{count}</strong>
                <span>{name}</span>
              </div>
            ))}
          </div>
        </div>
      )}
      {has.settings && (
        <div>
          <CheckRow
            checked={choice.settings}
            onChange={(settings) => {
              onChange({ settings })
            }}
          >
            设置
            <div className={css.backup}>
              {settingChanges.length === 0 ? '没有变化' : `${settingChanges.length} 项会变`}
            </div>
          </CheckRow>
          {settingChanges.map((change) => (
            <div key={change.id} className={css.change}>
              <span>{change.label}</span>
              <span>
                {change.to === null ? (
                  '有变化'
                ) : (
                  <>
                    <i>{change.from} → </i>
                    {change.to}
                  </>
                )}
              </span>
            </div>
          ))}
        </div>
      )}
    </ListCard>
  )
}

function Overlaps({ plan }: { plan: ImportPlan }) {
  if (plan.overlaps.length === 0) return null
  return (
    <Note>
      <strong>有 {plan.overlaps.length} 次经期日期重叠</strong>
      {plan.overlaps.map(({ local, incoming, merged }) => (
        <div key={`${local.start}${incoming.start}`}>
          本机 {rangeText(local.start, local.end)}，备份 {rangeText(incoming.start, incoming.end)}
          。将合成 {rangeText(merged.start, merged.end)}。
        </div>
      ))}
    </Note>
  )
}

interface CoverConfirmProps {
  records: boolean
  total: number
  onCancel: () => void
  onConfirm: () => void
}

function CoverConfirm({ records, total, onCancel, onConfirm }: CoverConfirmProps) {
  const [message, setMessage] = useState<{ text: string; bad: boolean } | null>(null)
  return (
    <Confirm
      title="用备份覆盖本机？"
      message={
        records
          ? `本机现有的 ${recordCount(getVault().items)} 条记录会全部换成备份里的 ${total} 条，不能恢复。建议先导出一份。`
          : '本机的设置会换成备份里的，不能恢复。记录不受影响。'
      }
      cancel="取消"
      confirm="覆盖"
      onCancel={onCancel}
      onConfirm={onConfirm}
    >
      <div className={css.stack}>
        <span />
        <Button
          variant="tinted"
          wide
          onPress={() => {
            void exportFile(['records', 'settings', 'draft']).then(setMessage)
          }}
        >
          先导出本机数据
        </Button>
        {message && <Note alert={message.bad}>{message.text}</Note>}
      </div>
    </Confirm>
  )
}
