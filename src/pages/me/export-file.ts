import { backupName, type Part } from '../../lib/backup'
import { currentDate } from '../../lib/dates'
import { saveFile } from '../../state/save-file'
import { exportBackup, markBackup } from '../../state/vault'

/** 导出并返回要显示的话；取消时返回 null */
export async function exportFile(
  parts: readonly Part[],
): Promise<{ text: string; bad: boolean } | null> {
  try {
    const now = new Date()
    const text = await exportBackup(parts, now)
    const name = backupName(currentDate().toString())
    const outcome = await saveFile(name, text)
    if (outcome === 'cancelled') return null
    // 只导出设置不算备份过
    if (parts.includes('records')) await markBackup(now.getTime())
    return {
      text:
        outcome === 'shared'
          ? '已导出。换设备或重装后，用它就能恢复。'
          : `已存到下载文件夹，文件名是 ${name}。`,
      bad: false,
    }
  } catch {
    return { text: '没有导出成功，请再试一次。', bad: true }
  }
}
