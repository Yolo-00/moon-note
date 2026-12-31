import lotus from './lotus'
import moonWhite from './moon-white'
import morningMist from './morning-mist'
import type { Theme } from './types'

/**
 * 主题总配置。
 *
 * 加主题：新建文件夹写配置 → 在这里引入 → 放进 themes。
 * 停用主题：从 themes 里去掉即可，正在用它的人会回到默认主题。
 */
export const themes: readonly Theme[] = [morningMist, lotus, moonWhite]

/** 第一次打开时用的主题；用户自己选过之后以用户的为准 */
export const defaultTheme = morningMist
