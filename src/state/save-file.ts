import { platformOf } from './install'

export type SaveOutcome = 'shared' | 'downloaded' | 'cancelled'

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  // 立刻收回有的浏览器会存不下来
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 60_000)
}

/** 手机上调出系统分享，方便存到“文件”或发给自己；电脑直接下载 */
export async function saveFile(name: string, text: string): Promise<SaveOutcome> {
  const file = new File([text], name, { type: 'application/json' })
  const phone = platformOf(navigator.userAgent, navigator.maxTouchPoints) !== 'desktop'
  // 旧浏览器没有这两个方法，类型里写的是一定有
  const canShare = phone && 'canShare' in navigator && navigator.canShare({ files: [file] })
  if (canShare) {
    try {
      await navigator.share({ files: [file] })
      return 'shared'
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return 'cancelled'
    }
  }
  download(file)
  return 'downloaded'
}
