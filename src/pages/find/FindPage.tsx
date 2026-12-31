import { parseDate } from '@internationalized/date'
import { useDeferredValue, useMemo, useState } from 'react'
import { Button } from '../../components/Button/Button'
import { Card } from '../../components/Card/Card'
import { ChooseMany } from '../../components/Choice/Choice'
import { type Option } from '../../components/Choice/options'
import { FieldButton, SearchField } from '../../components/Field/Field'
import { Icon } from '../../components/Icon/Icon'
import { PageHead } from '../../components/PageHead/PageHead'
import { PickSheet } from '../../components/PickSheet/PickSheet'
import { RecordRow } from '../../components/RecordRow/RecordRow'
import { dateText, dateTextOf, monthText } from '../../lib/dates'
import { allRows, rowDay, rowTime, type Row } from '../../lib/diary'
import { emptyQuery, search, type Query } from '../../lib/search'
import { entryList } from '../../records/registry'
import type { EntryId } from '../../records/types'
import { hiddenKindsSetting } from '../../settings/registry'
import { useDiary, useSetting } from '../../state/hooks'
import css from './FindPage.module.css'

/** 一次先显示这么多，滚不完时再点“显示更多”；几千条一起画会卡 */
const PAGE = 100

interface FindPageProps {
  query: Query
  onQuery: (query: Query) => void
  onEdit: (id: string, day: string) => void
  onAdd: () => void
}

export function FindPage({ query, onQuery, onEdit, onAdd }: FindPageProps) {
  const diary = useDiary()
  const hidden = useSetting(hiddenKindsSetting)
  const [picking, setPicking] = useState<'from' | 'to' | null>(null)
  const [limit, setLimit] = useState(PAGE)
  const slow = useDeferredValue(query)
  const groups = useMemo(() => search(diary, slow, hidden), [diary, slow, hidden])
  const total = groups.reduce((sum, g) => sum + g.rows.length, 0)
  const blank = useMemo(() => allRows(diary).length === 0, [diary])
  const kinds = entryList.filter((k) => !hidden.includes(k.kind))
  const options: Option<EntryId | 'all'>[] = [
    { id: 'all', label: '全部' },
    ...kinds.map((k) => ({ id: k.kind, label: k.name })),
  ]
  const { today } = diary

  const change = (patch: Partial<Query>) => {
    setLimit(PAGE)
    onQuery({ ...query, ...patch })
  }
  const time = (row: Row) => {
    const day = rowDay(row, diary)
    return `${dateTextOf(day, today)} ${rowTime(row)}`.trim()
  }

  const shown: typeof groups = []
  let left = limit
  for (const group of groups) {
    if (left <= 0) break
    shown.push({ ...group, rows: group.rows.slice(0, left) })
    left -= group.rows.length
  }

  return (
    <>
      <PageHead title="查询" />
      <div className={css.layout}>
        <div>
          <SearchField
            label="搜索备注、症状、随手记"
            placeholder="搜索备注、症状、随手记"
            icon={<Icon name="search" />}
            maxLength={100}
            value={query.text}
            onChange={(text) => {
              change({ text })
            }}
          />
          <ChooseMany
            label="类型"
            options={options}
            value={query.types.length === 0 ? ['all'] : query.types}
            onChange={(next) => {
              const justAll = next.includes('all') && query.types.length > 0
              change({ types: justAll ? [] : next.filter((id) => id !== 'all') })
            }}
          />
          <div className={css.label}>时间</div>
          <div className={css.dates}>
            <FieldButton
              label="从"
              hideLabel
              value={query.from ? dateTextOf(query.from, today) : '不限'}
              onPress={() => {
                setPicking('from')
              }}
            />
            <FieldButton
              label="到"
              hideLabel
              value={query.to ? dateTextOf(query.to, today) : '今天'}
              onPress={() => {
                setPicking('to')
              }}
            />
          </div>
        </div>
        <div>
          {blank ? (
            <div className={css.none} role="status">
              <h2>还没有记录</h2>
              <p>记下第一条，以后就能在这里查</p>
              <Button onPress={onAdd}>记一条</Button>
            </div>
          ) : total === 0 ? (
            <div className={css.none} role="status">
              <h2>没有找到相关记录</h2>
              <p>换个词，或者放宽时间再试试</p>
              <Button
                variant="soft"
                onPress={() => {
                  change(emptyQuery)
                }}
              >
                查看全部记录
              </Button>
            </div>
          ) : (
            <>
              <p className={css.count} role="status">
                找到 {total} 条
              </p>
              <div className={css.groups}>
                {shown.map((group) => (
                  <Card key={group.month} title={monthText(parseDate(`${group.month}-01`), today)}>
                    {group.rows.map((row) => (
                      <RecordRow
                        key={row.key}
                        row={row}
                        time={time(row)}
                        onPress={() => {
                          onEdit(row.recordId, rowDay(row, diary))
                        }}
                      />
                    ))}
                  </Card>
                ))}
                {total > limit && (
                  <Button
                    variant="tinted"
                    wide
                    onPress={() => {
                      setLimit(limit + PAGE)
                    }}
                  >
                    显示更多
                  </Button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
      {picking && (
        <PickSheet
          key={picking}
          title={picking === 'from' ? '从哪天' : '到哪天'}
          value={query[picking] ?? today.toString()}
          max={picking === 'from' && query.to ? parseDate(query.to) : today}
          {...(picking === 'to' && query.from ? { min: parseDate(query.from) } : {})}
          extras={[
            {
              label: picking === 'from' ? '不限' : `到今天（${dateText(today)}）`,
              onPress: () => {
                change({ [picking]: null })
                setPicking(null)
              },
            },
          ]}
          onDone={(day) => {
            change({ [picking]: day })
            setPicking(null)
          }}
          onClose={() => {
            setPicking(null)
          }}
        />
      )}
    </>
  )
}
