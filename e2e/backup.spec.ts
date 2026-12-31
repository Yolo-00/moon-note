import { readFile } from 'node:fs/promises'
import { expect, test, type Page } from '@playwright/test'
import { itemsOf, make, period } from '../src/lib/testing'
import { backupFile, open, openWith, pickFile, tab, unlock } from './helpers'
import { NOW, PASSWORD, sample, setting } from './sample'

const goImport = async (page: Page, file: Awaited<ReturnType<typeof backupFile>>) => {
  await tab(page, '我的')
  await page.getByRole('button', { name: '导入备份' }).click()
  await pickFile(page, '选择备份文件', file)
  await page.getByLabel('备份的密码').fill(PASSWORD)
  await page.getByRole('button', { name: '下一步' }).click()
}

test('导出的备份看不到原文，在新设备上能恢复', async ({ page, browser, browserName }) => {
  // 手机上走系统分享，这里让它改成下载
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { value: () => false })
  })
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: '导出备份' }).click()
  const wait = page.waitForEvent('download')
  await page.getByRole('button', { name: '导出', exact: true }).click()
  const download = await wait
  expect(download.suggestedFilename()).toBe('moon-note-backup-2026-12-10.json')
  const buffer = await readFile(await download.path())
  expect(buffer.toString()).not.toMatch(/火锅|condom|2026-12-04/)

  const other = await (await browser.newContext()).newPage()
  await open(other)
  await other.getByRole('button', { name: /从备份恢复/ }).click()
  await pickFile(other, '选择备份文件', {
    name: 'a.json',
    mimeType: 'application/json',
    buffer,
  })
  await other.getByLabel('备份的密码').fill(PASSWORD)
  await other.getByRole('button', { name: '下一步' }).click()
  await other.getByRole('button', { name: '确认导入' }).click()
  await expect(other.getByText('晚上和朋友吃饭'), browserName).toBeVisible()
  await other.context().close()
})

test('合并：两边都留，重叠的经期合成一次，再导一次没有变化', async ({ page }) => {
  await openWith(page)
  const file = await backupFile(
    itemsOf(
      { ...period('2026-12-03', '2026-12-07'), createdAt: NOW.getTime(), updatedAt: NOW.getTime() },
      setting('mode', 'dark'),
    ),
  )
  await goImport(page, file)
  await expect(page.getByText(/将合成 12月3日至8日/)).toBeVisible()
  await page.getByRole('button', { name: '确认导入' }).click()
  await tab(page, '日历')
  await expect(page.getByText('晚上和朋友吃饭')).toBeVisible()
  await expect(page.getByRole('button', { name: /12月3日/ })).toHaveAccessibleName(/经期/)
  await goImport(page, file)
  await expect(page.getByText(/将合成/)).toHaveCount(0)
})

test('覆盖：先确认，本机记录换成备份里的', async ({ page }) => {
  await openWith(page)
  await goImport(page, await backupFile(itemsOf(period('2026-12-01', '2026-12-05'))))
  await page.getByRole('radio', { name: '覆盖' }).click()
  await page.getByRole('button', { name: '确认导入' }).click()
  await expect(page.getByText('用备份覆盖本机？')).toBeVisible()
  await page.getByRole('button', { name: '覆盖', exact: true }).click()
  await tab(page, '日历')
  await expect(page.getByText('今天还没有记录')).toBeVisible()
})

test('改密码后旧密码打不开，新密码能打开', async ({ page }) => {
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: '修改密码' }).click()
  await page.getByLabel('现在的密码').fill(PASSWORD)
  await page.getByLabel('新密码', { exact: true }).fill('another-pass-9')
  await page.getByLabel('再输入一次新密码').fill('another-pass-9')
  await page.getByRole('button', { name: '修改密码', exact: true }).click()
  await expect(page.getByText(/密码已修改/)).toBeVisible()
  await page.reload()
  await unlock(page)
  await expect(page.getByText('密码不对，请再试一次。')).toBeVisible()
  await unlock(page, 'another-pass-9')
  await expect(page.getByText('晚上和朋友吃饭')).toBeVisible()
})

test('清空全部数据要输密码，清完回到第一次打开', async ({ page }) => {
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: /^清空全部数据/ }).click()
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await expect(page.getByText('请先输入密码。')).toBeVisible()
  await page.getByLabel('输入密码确认').fill(PASSWORD)
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await open(page)
  await expect(page.getByLabel('设置密码', { exact: true })).toBeVisible()
})

test('同时开两个标签页，后写的不会盖掉先写的', async ({ page, context }) => {
  await openWith(page)
  const other = await context.newPage()
  await other.clock.setFixedTime(NOW)
  await other.goto('')
  await unlock(other)
  await expect(other.getByRole('navigation')).toBeVisible()
  for (const [p, text] of [
    [page, '第一页写的'],
    [other, '第二页写的'],
  ] as const) {
    await p.getByRole('button', { name: '添加记录' }).first().click()
    await p.getByRole('dialog').locator('label, button').filter({ hasText: '随手记' }).click()
    await p.getByLabel('内容').fill(text)
    await p.getByRole('button', { name: '保存', exact: true }).click()
    await expect(p.getByRole('dialog')).toHaveCount(0)
  }
  for (const p of [page, other]) {
    await expect(p.getByText('第一页写的')).toBeVisible()
    await expect(p.getByText('第二页写的')).toBeVisible()
  }
})

test('一万条记录，保存不超过 0.3 秒', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', '只在一个浏览器里量时间')
  test.setTimeout(90_000)
  const items = new Map(sample())
  for (let i = 0; i < 10_000; i += 1) {
    const day = new Date(Date.UTC(2016, 0, 1 + (i % 3600))).toISOString().slice(0, 10)
    const id = `many-${i}`
    items.set(id, make('note', id, { at: `${day}T08:00`, text: `第 ${i} 条` }))
  }
  await openWith(page, items)
  await page.getByRole('button', { name: '添加记录' }).first().click()
  await page.getByRole('dialog').locator('label, button').filter({ hasText: '随手记' }).click()
  await page.getByLabel('内容').fill('第一万零一条')
  const spent = await page.evaluate(async () => {
    const button = [...document.querySelectorAll('button')].find((b) => b.textContent === '保存')
    const from = performance.now()
    button?.click()
    while (document.querySelector('[role=dialog]')) await new Promise(requestAnimationFrame)
    return performance.now() - from
  })
  test.info().annotations.push({ type: '保存用时', description: `${Math.round(spent)} 毫秒` })
  expect(spent).toBeLessThan(300)
})
