import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const THEMES = ['晨雾', '藕粉', '月白']
const MODES = ['浅色', '深色']
const SAMPLES = ['平常', '经期', '易孕期', '推迟', '暂停预测', '没有记录']

const pick = async (page: Page, name: string) => {
  await page
    .locator('label')
    .filter({ hasText: new RegExp(`^${name}$`) })
    .click()
  await expect(page.getByRole('radio', { name, exact: true })).toBeChecked()
}

test('全程没有外部请求、安全策略报错和其他报错', async ({ page, baseURL }) => {
  const problems: string[] = []
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(m.text())
  })
  page.on('pageerror', (e) => problems.push(e.message))
  page.on('request', (r) => {
    if (!r.url().startsWith(baseURL ?? '') && !/^(data|blob):/.test(r.url())) problems.push(r.url())
  })
  await page.goto('')
  for (const theme of THEMES) {
    await pick(page, theme)
    for (const sample of SAMPLES) await pick(page, sample)
  }
  await page.waitForTimeout(500)
  expect(problems).toEqual([])
})

test.describe('每套主题', () => {
  for (const theme of THEMES) {
    for (const mode of MODES) {
      test(`${theme} ${mode}：无障碍检查通过`, async ({ page }) => {
        await page.emulateMedia({ reducedMotion: 'reduce' })
        await page.goto('')
        await pick(page, theme)
        await pick(page, mode)
        for (const sample of SAMPLES) {
          await pick(page, sample)
          const { violations } = await new AxeBuilder({ page }).analyze()
          expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html ?? ''}`)).toEqual([])
        }
      })
    }
  }
})

test('选过的主题和深浅色，重新打开还在', async ({ page }) => {
  await page.goto('')
  await pick(page, '月白')
  await pick(page, '深色')
  const before = await page.evaluate(() => getComputedStyle(document.body).backgroundImage)
  await page.reload()
  await expect(page.getByRole('radio', { name: '月白' })).toBeChecked()
  await expect(page.getByRole('radio', { name: '深色' })).toBeChecked()
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundImage)).toBe(before)
})

test('跟随系统时，系统换深浅色马上跟着变', async ({ page }) => {
  const scheme = () => page.evaluate(() => document.documentElement.style.colorScheme)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('')
  expect(await scheme()).toBe('light')
  await page.emulateMedia({ colorScheme: 'dark' })
  await expect.poll(scheme).toBe('dark')
})

test('晨雾：点一下圆球换一种说法', async ({ page }) => {
  await page.goto('')
  await page.getByRole('button', { name: /距下次经期约/ }).click()
  await expect(page.getByRole('button', { name: /今天是周期第.*预计.*开始/ })).toBeVisible()
  await page.getByRole('button', { name: /今天是周期第/ }).press('Enter')
  await expect(page.getByRole('button', { name: /距下次经期约/ })).toBeVisible()
})

test('藕粉：点花瓣、按左右键能看某一天，点圆心回到今天', async ({ page }) => {
  await page.goto('')
  await pick(page, '藕粉')
  const ring = page.getByRole('slider', { name: '选一天看看' })
  await expect(ring).toHaveAttribute('aria-valuenow', '7')
  const box = await ring.boundingBox()
  if (!box) throw new Error('没有找到花瓣')
  // 第 15 片在正下方
  await page.mouse.click(box.x + box.width / 2, box.y + box.height - 20)
  await expect(ring).toHaveAttribute('aria-valuenow', '15')
  await expect(page.getByText('预计排卵')).toBeVisible()
  await ring.press('ArrowRight')
  await expect(ring).toHaveAttribute('aria-valuetext', /易孕期，9 天后，周期第 16 天/)
  await page.getByRole('button', { name: /回到今天/ }).click()
  await expect(page.getByText('距下次经期约')).toBeVisible()
})

test('月白：拖弧线能看前后几天，点月亮回到今天', async ({ page }) => {
  await page.goto('')
  await pick(page, '月白')
  const arc = page.getByRole('slider', { name: '选一天看看' })
  await expect(arc).toHaveAttribute('aria-valuenow', '8')
  const box = await arc.boundingBox()
  if (!box) throw new Error('没有找到弧线')
  const y = box.y + box.height / 2
  await page.mouse.move(box.x + box.width / 2, y)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width - 2, y, { steps: 8 })
  await page.mouse.up()
  await expect(arc).toHaveAttribute('aria-valuenow', '15')
  await expect(page.getByText('7 天后，周期第 14 天')).toBeVisible()
  await arc.press('Home')
  await expect(arc).toHaveAttribute('aria-valuenow', '1')
  await page.getByRole('button', { name: '回到今天' }).click()
  await expect(page.getByText('距下次经期约')).toBeVisible()
})

test('各种宽度都不出现横向滚动', async ({ page }) => {
  await page.goto('')
  for (const theme of THEMES) {
    await pick(page, theme)
    for (const width of [320, 390, 820, 1180, 1440]) {
      await page.setViewportSize({ width, height: 800 })
      const extra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      )
      expect(extra, `${theme} ${width}`).toBe(0)
    }
  }
})

test('减弱动态效果时没有动画', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('')
  for (const theme of THEMES) {
    await pick(page, theme)
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
  }
})

test('被别的网页嵌入时不显示内容', async ({ page, baseURL }) => {
  const outer = 'http://localhost:4173/outer.html'
  await page.route(outer, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<iframe src="${baseURL ?? ''}"></iframe>`,
    }),
  )
  await page.goto(outer)
  const inner = page.frameLocator('iframe')
  // 先确认里面确实打开了月笺，再确认它什么都没显示
  await expect.poll(() => inner.locator('html').evaluate(() => document.title)).toBe('月笺')
  await page.waitForTimeout(500)
  await expect(inner.locator('#root')).toBeEmpty()
})

test.describe('主题的图形加载失败', () => {
  test.use({ serviceWorkers: 'block' })
  test('换回默认圆球，其他内容照常', async ({ page }) => {
    await page.goto('')
    await page.route(/assets\/Hero-.*\.js/, (route) => route.abort())
    await pick(page, '月白')
    await expect(page.getByRole('button', { name: /距下次经期约/ })).toBeVisible()
    await pick(page, '晨雾')
    await expect(page.getByRole('button', { name: /距下次经期约/ })).toBeVisible()
  })
})

test('装好后断网也能打开，三套主题都能用', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright 的 WebKit 断网时不走离线缓存')
  await page.goto('')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await context.setOffline(true)
  await page.reload()
  await pick(page, '藕粉')
  await expect(page.getByRole('slider')).toBeVisible()
  await pick(page, '月白')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuemax', '15')
})
