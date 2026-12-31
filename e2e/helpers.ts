import { expect, type Page } from '@playwright/test'
import { buildBackup, type Part } from '../src/lib/backup'
import { createKey } from '../src/lib/crypto'
import type { Draft } from '../src/records/form'
import type { Items } from '../src/records/types'
import { NOW, PASSWORD, sample } from './sample'

/** 按同样的格式做一份备份，用来把例子放进去 */
export async function backupFile(
  items: Items,
  options: { password?: string; parts?: readonly Part[]; draft?: Draft | null } = {},
) {
  const { password = PASSWORD, parts = ['records', 'settings', 'draft'], draft = null } = options
  const { key, box } = await createKey(password)
  const text = await buildBackup(key, box, { items: items.values(), draft }, parts, NOW)
  return {
    name: 'moon-note-backup-2026-12-09.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  }
}

/** 打开网页，跳过手机上的安装引导 */
export async function open(page: Page) {
  await page.clock.setFixedTime(NOW)
  await page.goto('')
  const skip = page.getByRole('button', { name: /先在浏览器里试试|先不安装/ })
  await expect(skip.or(page.getByLabel('设置密码', { exact: true }))).toBeVisible()
  if (await skip.isVisible()) await skip.click()
}

export async function pickFile(
  page: Page,
  button: string,
  file: Awaited<ReturnType<typeof backupFile>>,
) {
  const chooser = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: button }).click()
  await (await chooser).setFiles(file)
}

/** 从备份恢复，直接进到有内容的日历 */
export async function openWith(page: Page, items: Items = sample(), draft: Draft | null = null) {
  const file = await backupFile(items, { draft })
  await open(page)
  await page.getByRole('button', { name: /从备份恢复/ }).click()
  await pickFile(page, '选择备份文件', file)
  await page.getByLabel('备份的密码').fill(PASSWORD)
  await page.getByRole('button', { name: '下一步' }).click()
  await page.getByRole('button', { name: '确认导入' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
}

/** 设密码并跳过补录，进到空的日历 */
export async function openEmpty(page: Page) {
  await open(page)
  await page.getByLabel('设置密码', { exact: true }).fill(PASSWORD)
  await page.getByLabel('再输入一次').fill(PASSWORD)
  await page.getByRole('button', { name: '开始使用' }).click()
  await page.getByRole('button', { name: '跳过，以后再填' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
}

export const tab = (page: Page, name: '日历' | '统计' | '查询' | '我的') =>
  page.getByRole('navigation').getByRole('button', { name }).click()

export const unlock = async (page: Page, password = PASSWORD) => {
  await page.getByLabel('密码', { exact: true }).fill(password)
  await page.getByRole('button', { name: '打开', exact: true }).click()
}

/** 收集报错和发到外面的请求 */
export function watch(page: Page, baseURL = '') {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text())
  })
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL) && !/^(data|blob):/.test(r.url())) problems.push(r.url())
  })
  return problems
}
