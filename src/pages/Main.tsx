import { useEffect, useState } from 'react'
import { Confirm } from '../components/Sheet/Sheet'
import { Shell, type Tab } from '../components/Shell/Shell'
import { currentTime, stampText } from '../lib/dates'
import { emptyQuery } from '../lib/search'
import { entries } from '../records/registry'
import type { EntryId } from '../records/types'
import { useToday } from '../state/hooks'
import { useThemeSync } from '../state/theme-sync'
import { showToast } from '../state/toast'
import { getVault, replaceItems, saveDraft } from '../state/vault'
import { CalendarPage, type CalendarState } from './calendar/CalendarPage'
import { RecordEditor, type Task } from './entry/RecordEditor'
import { FindPage } from './find/FindPage'
import { ExportPage } from './me/ExportPage'
import { ImportPage } from './me/ImportPage'
import { MePage, type SubName } from './me/MePage'
import { PasswordPage } from './me/PasswordPage'
import { PausePage } from './me/PausePage'
import { SymptomsPage } from './me/SymptomsPage'
import { ThemePage } from './me/ThemePage'
import { TypesPage } from './me/TypesPage'
import { ReportPage } from './report/ReportPage'
import { StatsPage } from './stats/StatsPage'

/** 解锁后的全部页面。锁定时整个移除，翻到哪个月、查了什么都跟着清掉 */
export function Main() {
  useThemeSync()
  const today = useToday()
  const [tab, setTab] = useState<Tab>('calendar')
  const [sub, setSub] = useState<SubName | null>(null)
  const [query, setQuery] = useState(emptyQuery)
  // 没选过日子时跟着今天走，过了零点也对
  const [chosen, setChosen] = useState<CalendarState | null>(null)
  const [task, setTask] = useState<Task | null>(null)
  const [draft, setDraft] = useState(() => getVault().draft)
  const calendar = chosen ?? { month: today.set({ day: 1 }), selected: today }

  useEffect(() => {
    scrollTo(0, 0)
  }, [tab, sub])

  const go = (next: Tab) => {
    setSub(null)
    setTab(next)
  }
  const open = (page: SubName) => {
    setTab('me')
    setSub(page)
  }
  const add = (type: EntryId | null) => {
    const now = currentTime()
    const day = tab === 'calendar' ? calendar.selected.toString() : now.slice(0, 10)
    // 点了过去某天再添加，默认就是那天；未来的日子不能记
    const at = day < now.slice(0, 10) ? `${day}T${now.slice(11)}` : now
    setTask({ mode: 'add', type, at })
  }
  const edit = (id: string, day: string) => {
    setTask({ mode: 'edit', id, at: `${day}T00:00` })
  }
  const back = () => {
    setSub(null)
  }

  return (
    <>
      <Shell
        tab={tab}
        onTab={go}
        onAdd={() => {
          add(null)
        }}
      >
        {tab === 'calendar' && (
          <CalendarPage
            state={calendar}
            onState={setChosen}
            onAdd={add}
            onEdit={(id) => {
              edit(id, calendar.selected.toString())
            }}
            onBackup={() => {
              open('export')
            }}
          />
        )}
        {tab === 'stats' && (
          <StatsPage
            onReport={() => {
              open('report')
            }}
          />
        )}
        {tab === 'find' && (
          <FindPage
            query={query}
            onQuery={setQuery}
            onEdit={edit}
            onAdd={() => {
              add(null)
            }}
          />
        )}
        {tab === 'me' && (sub ? <Sub page={sub} onBack={back} /> : <MePage onOpen={setSub} />)}
      </Shell>
      {task && (
        <RecordEditor
          task={task}
          onClose={() => {
            setTask(null)
          }}
        />
      )}
      {draft && (
        <Confirm
          title={`有一条没写完的${entries[draft.form.type].name}`}
          message={`${stampText(draft.savedAt)}，自动保存`}
          cancel="不要了"
          confirm="继续写"
          onDismiss={() => {
            // 按 Esc 或返回不能算放弃，打开接着写最稳妥
            setDraft(null)
            setTask({ mode: 'draft', form: draft.form })
          }}
          onConfirm={() => {
            setDraft(null)
            setTask({ mode: 'draft', form: draft.form })
          }}
          onCancel={() => {
            setDraft(null)
            void saveDraft(null, Date.now()).catch(() => undefined)
          }}
        />
      )}
    </>
  )
}

function Sub({ page, onBack }: { page: SubName; onBack: () => void }) {
  if (typeof page === 'object') return <ThemePage initial={page.theme} onBack={onBack} />
  switch (page) {
    case 'export':
      return <ExportPage onBack={onBack} />
    case 'import':
      return (
        <ImportPage
          onBack={onBack}
          onImport={async (build, content) => {
            await replaceItems(build, content.draft ?? undefined)
            showToast('导入完成')
            onBack()
          }}
        />
      )
    case 'types':
      return <TypesPage onBack={onBack} />
    case 'symptoms':
      return <SymptomsPage onBack={onBack} />
    case 'pause':
      return <PausePage onBack={onBack} />
    case 'report':
      return <ReportPage onBack={onBack} />
    case 'password':
      return <PasswordPage onBack={onBack} />
  }
}
