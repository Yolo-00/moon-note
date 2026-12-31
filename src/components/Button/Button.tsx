import { Button as AriaButton, type ButtonProps as AriaButtonProps } from 'react-aria-components'
import css from './Button.module.css'

interface ButtonProps extends Omit<AriaButtonProps, 'className' | 'style'> {
  /** primary 主要；soft 灰底；tinted 灰底强调色字；quiet 没有底；muted 小灰字；icon 只有图标 */
  variant?: 'primary' | 'soft' | 'tinted' | 'quiet' | 'muted' | 'icon'
  wide?: boolean
}

export function Button({ variant = 'primary', wide = false, ...props }: ButtonProps) {
  return (
    <AriaButton {...props} className={`${css.button} ${css[variant]} ${wide ? css.wide : ''}`} />
  )
}
