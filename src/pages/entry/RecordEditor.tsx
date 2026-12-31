import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { AddMenu } from '../../components/AddMenu/AddMenu'
import { TypeGrid } from '../../components/AddMenu/TypeGrid'
import { Button } from '../../components/Button/Button'
import { Disc } from '../../components/Icon/Icon'
import { Note } from '../../components/Note/Note'
import { Confirm, Sheet } from '../../components/Sheet/Sheet'
import { currentDate, currentTime, dateTextOf, rangeText, stampText, timeOf } from '../../lib/dates'
import type { EntryForm } from '../../records/form'
import { forms } from '../../records/forms'
import { entries, entryList } from '../../records/registry'
import {
  buildDelete,
  buildSave,
  buildUndo,
  editForm,
  openForm,
  type Clash,
} from '../../records/save'
import type { EntryId, Item, Items } from '../../records/types'
import { hiddenKindsSetting } from '../../settings/registry'
import { useDiary, useSetting } from '../../state/hooks'
import { saveProblem } from '../../state/problems'
import { showToast } from '../../state/toast'
import { commit, getVault, saveDraft, type Commit } from '../../state/vault'
import { useTheme } from '../../themes/store'
import css from './RecordEditor.module.css'

const DRAFT_DELAY = 800

/** 打开编辑弹窗时要做什么 */
export type Task =
  | { mode: 'add'; type: EntryId | null; at: string }
  | { mode: 'edit'; id: string; at: string }
  | { mode: 'draft'; form: EntryForm }

const undoOf = ({ changes, before }: Commit) => {
  commit(() => buildUndo(changes, before, Date.now())).then(
    () => {
      showToast('已撤销')
    },
    () => {
      showToast('没有撤销成功，请再试一次')
    },
  )
}

const startForm = (task: Task, items: Items): EntryForm => {
  if (task.mode === 'edit') return editForm(task.id, items, task.at)
  if (task.mode === 'add') return openForm(task.type ?? 'period', task.at, items, currentDate())
  const { form } = task
  // 草稿改的那条后来被删了，就当成新的一条
  return form.id !== null && !items.has(form.id) ? { ...form, id: null } : form
}

const same = (a: EntryForm, b: EntryForm) => JSON.stringify(a) === JSON.stringify(b)

/** 没关掉之前自动存草稿：停手一会儿存一次，切走时马上存 */
function useDraft(form: EntryForm, dirty: boolean) {
  const save = useEffectEvent(() => {
    if (dirty) void saveDraft(form, Date.now()).catch(() => undefined)
  })
  useEffect(() => {
    const timer = setTimeout(() => {
      save()
    }, DRAFT_DELAY)
    return () => {
      clearTimeout(timer)
    }
  }, [form])
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) save()
    }
    const onLeave = () => {
      save()
    }
    document.addEventListener('visibilitychange', onHide)
    addEventListener('pagehide', onLeave)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      removeEventListener('pagehide', onLeave)
    }
  }, [])
}

interface RecordEditorProps {
  task: Task
  onClose: () => void
}

/** 添加、修改一条记录 */
export function RecordEditor({ task, onClose }: RecordEditorProps) {
  const { theme } = useTheme()
  const diary = useDiary()
  const hidden = useSetting(hiddenKindsSetting)
  const kinds = entryList.filter((k) => !hidden.includes(k.kind))
  const [picking, setPicking] = useState(
    task.mode === 'add' && task.type === null && theme.parts.AddMenu !== undefined,
  )
  const [form, setForm] = useState(() => startForm(task, diary.items))
  // 草稿一打开就算改过，关掉时要先问
  const [clean, setClean] = useState<EntryForm | null>(task.mode === 'draft' ? null : form)
  const [problem, setProblem] = useState<{ text: string; clash?: Clash; retry?: boolean } | null>(
    null,
  )
  const [switching, setSwitching] = useState(false)
  const kindButton = useRef<HTMLButtonElement>(null)
  const [asking, setAsking] = useState<'leave' | 'delete' | null>(null)
  const [busy, setBusy] = useState(false)
  /** 换类型时，先前填的留着，换回来还在 */
  const kept = useRef(new Map<EntryId, EntryForm>())

  const dirty = clean === null || !same(form, clean)
  useDraft(form, dirty)

  const editing = task.mode === 'edit' || (task.mode === 'draft' && form.id !== null)
  const kind = entries[form.type]
  const Fields = forms[form.type]

  const change = (patch: Partial<EntryForm>) => {
    setForm((old) => ({ ...old, ...patch }))
    setProblem(null)
  }

  const switchTo = (type: EntryId) => {
    if (type === form.type) return
    kept.current.set(form.type, form)
    const opened = kept.current.get(type) ?? openForm(type, form.at, diary.items, currentDate())
    const next = { ...opened, at: form.at, note: opened.note || form.note }
    if (!dirty) setClean(next)
    setForm(next)
    setProblem(null)
  }

  const finish = async (build: (items: Items) => readonly Item[], text: string) => {
    setBusy(true)
    try {
      const done = await commit(build)
      onClose()
      showToast(text, {
        celebrate: text === '已保存',
        undo: () => {
          undoOf(done)
        },
      })
      await saveDraft(null, Date.now()).catch(() => undefined)
    } catch (error) {
      setAsking(null)
      setBusy(false)
      setProblem({ text: saveProblem(error), retry: true })
    }
  }

  const save = () => {
    const result = buildSave(form, getVault().items, Date.now(), currentTime())
    if (!result.ok) {
      setProblem({ text: result.message, ...(result.clash ? { clash: result.clash } : {}) })
      return
    }
    void finish((items) => {
      // 排队等待时别的标签页可能刚写过，用最新的内容再算一次
      const latest = buildSave(form, items, Date.now(), currentTime())
      return latest.ok ? latest.changes : result.changes
    }, '已保存')
  }

  const close = () => {
    if (busy) return false
    if (dirty) {
      setAsking('leave')
      return false
    }
    onClose()
    return true
  }

  if (picking) {
    return (
      <AddMenu
        kinds={kinds}
        onClose={onClose}
        onPick={(type) => {
          const next = openForm(type, form.at, diary.items, currentDate())
          setForm(next)
          setClean(next)
          setPicking(false)
        }}
      />
    )
  }

  const clash = problem?.clash
  const notice = problem && (
    <div className={css.notice}>
      <Note alert>{problem.text}</Note>
    </div>
  )
  const created = form.id === null ? undefined : diary.items.get(form.id)?.createdAt

  return (
    <>
      <Sheet
        title={editing ? '修改记录' : '添加记录'}
        onClose={close}
        notice={clash ? null : notice}
        footer={
          clash ? (
            <div className={css.even}>
              <Button
                variant="soft"
                onPress={() => {
                  const next = editForm(clash.id, diary.items, `${clash.start}T00:00`)
                  setForm(next)
                  setClean(next)
                  setProblem(null)
                }}
              >
                修改那一次
              </Button>
              <Button
                onPress={() => {
                  setProblem(null)
                }}
              >
                改日期
              </Button>
            </div>
          ) : editing ? (
            <div className={css.pair}>
              <Button
                variant="soft"
                isDisabled={busy}
                onPress={() => {
                  setAsking('delete')
                }}
              >
                删除
              </Button>
              <Button isDisabled={busy} onPress={save}>
                {problem?.retry ? '再试一次' : '保存修改'}
              </Button>
            </div>
          ) : (
            <Button wide isDisabled={busy} onPress={save}>
              {problem?.retry ? '再试一次' : '保存'}
            </Button>
          )
        }
      >
        {!editing && theme.parts.AddMenu === undefined ? (
          <TypeGrid kinds={kinds} value={form.type} onPick={switchTo} />
        ) : editing ? (
          <div className={css.kind}>
            <Disc name={kind.icon} warm={kind.warm} />
            <div>
              {kind.name}
              {created !== undefined && <small>{stampText(created)} 创建</small>}
            </div>
          </div>
        ) : (
          <>
            <button
              ref={kindButton}
              type="button"
              aria-expanded={switching}
              className={`${css.kind} ${css.change}`}
              onClick={() => {
                setSwitching(!switching)
              }}
            >
              <Disc name={kind.icon} warm={kind.warm} />
              {kind.name}
              <span>{switching ? '收起' : '换类型'}</span>
            </button>
            {switching && (
              <TypeGrid
                kinds={kinds}
                value={form.type}
                onPick={(type) => {
                  switchTo(type)
                  setSwitching(false)
                  // 选完这排类型就收起，焦点放回来，键盘才能接着用
                  kindButton.current?.focus()
                }}
              />
            )}
          </>
        )}
        <Fields form={form} onChange={change} diary={diary} notice={clash ? notice : null} />
      </Sheet>
      {asking === 'leave' && (
        <Confirm
          title="还没有保存"
          message="现在离开，刚才填的内容就没有了。"
          cancel="放弃内容"
          confirm="继续填写"
          onDismiss={() => {
            setAsking(null)
          }}
          onConfirm={() => {
            setAsking(null)
          }}
          onCancel={() => {
            onClose()
            void saveDraft(null, Date.now()).catch(() => undefined)
          }}
        />
      )}
      {asking === 'delete' && form.id !== null && (
        <Confirm
          title="删除这条记录？"
          message={`${whichOne(form)}会被删除，删除后不能恢复。`}
          cancel="保留"
          confirm="删除"
          busy={busy}
          onCancel={() => {
            setAsking(null)
          }}
          onConfirm={() => {
            const { id } = form
            if (id === null) return
            void finish(
              (items) => buildDelete(id, items, Date.now(), currentDate().toString()),
              '已删除',
            )
          }}
        />
      )}
    </>
  )
}

const whichOne = (form: EntryForm) =>
  form.type === 'period'
    ? `${rangeText(form.start, form.end)}的经期，和那几天的经量、痛经，`
    : `${dateTextOf(form.at.slice(0, 10))} ${timeOf(form.at)} 的${entries[form.type].name}记录`
