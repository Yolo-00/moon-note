import { InfoRow, ListCard } from '../../components/Card/Card'
import { Disc } from '../../components/Icon/Icon'
import { Switch } from '../../components/Switch/Switch'
import { entryList } from '../../records/registry'
import { hiddenKindsSetting } from '../../settings/registry'
import { saveSetting, useSetting } from '../../state/hooks'
import { SAVE_FAILED } from '../../state/problems'
import { showToast } from '../../state/toast'
import css from './me.module.css'
import { SubPage } from './SubPage'

export function TypesPage({ onBack }: { onBack: () => void }) {
  const hidden = useSetting(hiddenKindsSetting)
  return (
    <SubPage title="记录类型" onBack={onBack}>
      <div className={css.stack}>
        <ListCard>
          {entryList.map(({ kind, name, icon, warm }) =>
            kind === 'period' ? (
              <InfoRow key={kind} icon={icon} warm={warm} title={name}>
                <span className={css.backup}>一直显示</span>
              </InfoRow>
            ) : (
              <Switch
                key={kind}
                label={`显示${name}`}
                value={!hidden.includes(kind)}
                onChange={(show) => {
                  const next = show ? hidden.filter((id) => id !== kind) : [...hidden, kind]
                  saveSetting(hiddenKindsSetting, next).catch(() => {
                    showToast(SAVE_FAILED)
                  })
                }}
              >
                <span className={css.typeName}>
                  <Disc name={icon} warm={warm} />
                  {name}
                </span>
              </Switch>
            ),
          )}
        </ListCard>
        <p className={css.hintLeft}>
          关掉的类型不再出现在添加记录、统计和查询里。以前的记录不会删除，重新打开就能看到。
        </p>
      </div>
    </SubPage>
  )
}
