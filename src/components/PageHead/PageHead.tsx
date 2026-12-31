import type { ReactNode } from 'react'
import { Button } from '../Button/Button'
import { Icon } from '../Icon/Icon'
import css from './PageHead.module.css'

interface PageHeadProps {
  title: ReactNode
  onBack?: () => void
  children?: ReactNode
}

export function PageHead({ title, onBack, children }: PageHeadProps) {
  return (
    <header className={css.head}>
      <div className={css.title}>
        {onBack && (
          <span className={css.back}>
            <Button variant="icon" aria-label="返回" onPress={onBack}>
              <Icon name="left" />
            </Button>
          </span>
        )}
        <h1 className={css.title}>{title}</h1>
      </div>
      {children}
    </header>
  )
}
