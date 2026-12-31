import { expect, test } from '@playwright/test'
import { backupFile, open, openEmpty, openWith, pickFile, tab, unlock } from './helpers'
import { PASSWORD, sample } from './sample'

test('第一次使用：设密码、补录两次经期，马上有预测', async ({ page }) => {
  await open(page)
  const password = page.getByLabel('设置密码', { exact: true })
  const again = page.getByLabel('再输入一次')
  const start = page.getByRole('button', { name: '开始使用' })
  await password.fill('1234567890')
  await again.fill('1234567890')
  await start.click()
  await expect(page.getByText(/不能全是数字/).first()).toBeVisible()
  await password.fill(PASSWORD)
  await again.fill(`${PASSWORD}x`)
  await start.click()
  await expect(page.getByText('两次输入的不一样，请再输一次。')).toBeVisible()
  await again.fill(PASSWORD)
  await start.click()

  await page.getByRole('button', { name: '最近一次的开始日' }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /12月4日/ })
    .click()
  await page.getByRole('button', { name: '选好了' }).click()
  await page.getByRole('button', { name: /^上一次的开始日/ }).click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /11月6日/ })
    .click()
  await page.getByRole('button', { name: '选好了' }).click()
  await page.getByRole('button', { name: '完成', exact: true }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  // 间隔 28 天，下次是 1 月 1 日
  await expect(page.getByRole('button', { name: /22/ }).first()).toBeVisible()
  await tab(page, '统计')
  await expect(page.getByText('1月1日')).toBeVisible()
})

test('锁定后要密码才能看，密码不对打不开', async ({ page }) => {
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: '现在锁定' }).click()
  await expect(page.getByText('欢迎回来')).toBeVisible()
  await expect(page.getByText('经期')).toHaveCount(0)
  await unlock(page, 'wrong-password')
  await expect(page.getByText('密码不对，请再试一次。')).toBeVisible()
  await unlock(page)
  await expect(page.getByText('晚上和朋友吃饭')).toBeVisible()
})

test('关掉重新打开要输密码，记录还在，本机存的内容看不到原文', async ({ page }) => {
  await openWith(page)
  const stored = await page.evaluate(async () => {
    const out: string[] = [JSON.stringify(Object.entries(localStorage))]
    for (const { name } of await indexedDB.databases()) {
      const db = await new Promise<IDBDatabase>((done) => {
        const request = indexedDB.open(name ?? '')
        request.onsuccess = () => {
          done(request.result)
        }
      })
      for (const store of db.objectStoreNames) {
        const rows = await new Promise<unknown[]>((done) => {
          const request = db.transaction(store).objectStore(store).getAll()
          request.onsuccess = () => {
            done(request.result)
          }
        })
        const plain = (value: unknown): unknown =>
          value instanceof ArrayBuffer || ArrayBuffer.isView(value)
            ? new TextDecoder().decode(value)
            : value && typeof value === 'object'
              ? Object.entries(value).map(([k, v]) => [k, plain(v)])
              : value
        out.push(JSON.stringify(rows.map(plain)))
      }
      db.close()
    }
    return out.join('\n')
  })
  expect(stored.length).toBeGreaterThan(1000)
  for (const word of ['晚上和朋友吃饭', 'condom', '2026-12-04', PASSWORD]) {
    expect(stored).not.toContain(word)
  }
  await page.reload()
  await unlock(page)
  await expect(page.getByText('晚上和朋友吃饭')).toBeVisible()
})

test('切到后台马上遮住，超过时间自动锁定', async ({ page }) => {
  await openWith(page)
  const hide = (hidden: boolean) =>
    page.evaluate((value) => {
      Object.defineProperty(document, 'hidden', { configurable: true, value })
      document.dispatchEvent(new Event('visibilitychange'))
    }, hidden)
  await hide(true)
  await expect(page.getByRole('navigation')).toBeHidden()
  await page.clock.setFixedTime(new Date('2026-12-10T21:30:30'))
  await hide(false)
  await expect(page.getByRole('navigation')).toBeVisible()
  await hide(true)
  await page.clock.setFixedTime(new Date('2026-12-10T21:32:00'))
  await hide(false)
  await expect(page.getByText('欢迎回来')).toBeVisible()
})

test('忘记密码：清空后从头开始', async ({ page }) => {
  await openWith(page)
  await page.reload()
  await page.getByRole('button', { name: '忘记密码' }).click()
  await page.getByRole('button', { name: '清空并从头开始' }).click()
  await page.getByRole('button', { name: '清空', exact: true }).click()
  await expect(page.getByRole('button', { name: '忘记密码' })).toHaveCount(0)
  await expect(
    page.getByText('只存在你自己的设备里').or(page.getByText('先添加到主屏幕')),
  ).toBeVisible()
  await openEmpty(page)
  await expect(page.getByText('今天还没有记录')).toBeVisible()
})

test('从备份恢复：密码不对、文件不对都有说明', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /从备份恢复/ }).click()
  await pickFile(page, '选择备份文件', {
    name: 'other.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"a":1}'),
  })
  await expect(page.getByText('这不是月笺的备份文件，请重新选择。')).toBeVisible()
  await pickFile(page, '选择备份文件', await backupFile(sample()))
  await page.getByLabel('备份的密码').fill('wrong-password')
  await page.getByRole('button', { name: '下一步' }).click()
  await expect(page.getByText(/密码不对/)).toBeVisible()
})
