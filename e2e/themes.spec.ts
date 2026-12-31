import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { open, openWith, tab, unlock, watch } from './helpers'
import { sample, setting } from './sample'

const THEMES = [
  { id: 'morning-mist', name: '晨雾' },
  { id: 'lotus', name: '藕粉' },
  { id: 'moon-white', name: '月白' },
]
const withTheme = (id: string, mode = 'light') =>
  new Map([
    ...sample(),
    ...[setting('theme', id), setting('mode', mode)].map((s) => [s.id, s] as const),
  ])

const openAdd = async (page: Page, kind: string) => {
  await page.getByRole('button', { name: '添加记录' }).first().click()
  await page.getByRole('dialog').locator('label, button').filter({ hasText: kind }).click()
}

/** 弹窗开着时只查弹窗，后面被盖住的字不算 */
async function dialogOrPage(page: Page) {
  const axe = new AxeBuilder({ page })
  return (await page.getByRole('dialog').count()) > 0 ? axe.include('[role=dialog]') : axe
}

/** 走一遍主要页面，每到一处做一次检查 */
async function walk(page: Page, check: (where: string) => Promise<void>) {
  await check('日历')
  await page.getByRole('button', { name: '添加记录' }).first().click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await check('选类型')
  await page.keyboard.press('Escape')
  for (const kind of ['经期', '心情', '症状', '体温']) {
    await openAdd(page, kind)
    await check(`记${kind}`)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  for (const name of ['统计', '查询', '我的'] as const) {
    await tab(page, name)
    await check(name)
  }
  for (const name of [
    '导出备份',
    '导入备份',
    '记录类型',
    '自定义症状',
    '暂停预测',
    '给医生看的汇总',
    '修改密码',
    '藕粉',
  ]) {
    await page.getByRole('button', { name: new RegExp(`^${name}`) }).click()
    await check(name)
    await page.getByRole('button', { name: '返回' }).click()
  }
  await page.getByRole('button', { name: '现在锁定' }).click()
  await check('解锁')
}

for (const { id, name } of THEMES) {
  for (const mode of ['light', 'dark']) {
    test(`${name} ${mode}：每个页面无障碍检查通过、没有报错和外部请求`, async ({
      page,
      baseURL,
    }) => {
      test.setTimeout(120_000)
      const problems = watch(page, baseURL)
      await page.emulateMedia({ reducedMotion: 'reduce' })
      await openWith(page, withTheme(id, mode))
      await walk(page, async (where) => {
        // 主题的部件是用到才加载的，等换上来再查，否则查的是空白
        await expect(page.locator('[data-loading]')).toHaveCount(0)
        await page.waitForTimeout(200)
        const { violations } = await (await dialogOrPage(page)).analyze()
        for (const v of violations) problems.push(`${where} ${v.id}: ${v.nodes[0]?.html ?? ''}`)
        const moving = await page.evaluate(() => document.getAnimations().length)
        if (moving > 0) problems.push(`${where}：减弱动态效果时还有动画`)
      })
      expect(problems).toEqual([])
    })
  }

  test(`${name}：各种宽度都不出现横向滚动`, async ({ page }) => {
    test.setTimeout(120_000)
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await openWith(page, withTheme(id))
    const wide: string[] = []
    await walk(page, async (where) => {
      for (const width of [320, 390, 820, 1180, 1440]) {
        await page.setViewportSize({ width, height: 800 })
        const extra = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        )
        if (extra > 0) wide.push(`${where} ${width} 多出 ${extra}`)
      }
    })
    expect(wide).toEqual([])
  })
}

test('藕粉：点花瓣看某一天，花朵和水滴能选能取消', async ({ page }) => {
  await openWith(page, withTheme('lotus'))
  const ring = page.getByRole('slider', { name: '选一天看看' })
  await expect(ring).toHaveAttribute('aria-valuenow', '7')
  await ring.press('ArrowRight')
  await expect(ring).toHaveAttribute('aria-valuenow', '8')
  await page.getByRole('button', { name: /回到今天/ }).click()
  await expect(page.getByText('距下次经期约')).toBeVisible()
  await openAdd(page, '心情')
  const good = page.getByRole('radio', { name: '不错' })
  await good.click()
  await expect(good).toBeChecked()
  await good.click()
  await expect(good).not.toBeChecked()
  await good.click()
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByText('已保存')).toBeVisible()
})

test('月白：日历上下滚动换月，心情用滑杆选', async ({ page }) => {
  await openWith(page, withTheme('moon-white'))
  const title = page.getByRole('button', { name: /选择月份/ })
  await expect(title).toHaveText(/2026年12月/)
  await page.locator('[data-month="2026-11-01"]').evaluate((month: HTMLElement) => {
    month.parentElement?.scrollTo({ top: month.offsetTop })
  })
  await expect(title).toHaveText(/2026年11月/)
  await page.getByRole('button', { name: '上个月' }).click()
  await expect(title).toHaveText(/2026年10月/)
  await page.getByRole('button', { name: '今天', exact: true }).click()
  await expect(title).toHaveText(/2026年12月/)
  await openAdd(page, '心情')
  await expect(page.getByText('还没选')).toBeVisible()
  const slider = page.getByRole('dialog').getByRole('slider', { name: '心情' })
  await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', '不错')
})

test('换主题马上生效，重新打开时锁定页也是这套', async ({ page }) => {
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: '月白' }).click()
  await page.getByRole('button', { name: '使用月白' }).click()
  const background = () => page.evaluate(() => getComputedStyle(document.body).backgroundImage)
  await expect(page.getByText('已换成月白')).toBeVisible()
  const before = await background()
  await page.reload()
  await expect(page.getByText('欢迎回来')).toBeVisible()
  expect(await background()).toBe(before)
})

test('只用键盘也能选日子、加记录', async ({ page, browserName }) => {
  test.skip(browserName === 'webkit', 'iPhone 上没有 Tab 键')
  await openWith(page)
  await page.getByRole('button', { name: /12月10日/ }).focus()
  await page.keyboard.press('ArrowUp')
  await expect(page.getByRole('heading', { name: /12月3日/ })).toBeVisible()
  await page.getByRole('button', { name: '添加记录' }).first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('dialog')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('被别的网页嵌入时不显示内容', async ({ page, baseURL }) => {
  const outer = 'http://localhost:4173/outer.html'
  await page.route(outer, (route) =>
    route.fulfill({ contentType: 'text/html', body: `<iframe src="${baseURL ?? ''}"></iframe>` }),
  )
  await page.goto(outer)
  const inner = page.frameLocator('iframe')
  // 先确认里面确实打开了月笺，再确认它什么都没显示
  await expect.poll(() => inner.locator('html').evaluate(() => document.title)).toBe('月笺')
  await page.waitForTimeout(500)
  await expect(inner.locator('#root')).toBeEmpty()
})

test.describe('主题的专属部件加载失败', () => {
  test.use({ serviceWorkers: 'block' })
  test('换成默认的，照样能用', async ({ page }) => {
    await page.route(/assets\/(Hero|Calendar|AddMenu|DayMark|Pickers|Bars)-.*\.js/, (route) =>
      route.abort(),
    )
    await openWith(page, withTheme('moon-white'))
    await expect(page.getByRole('button', { name: /距下次经期约/ })).toBeVisible()
    await expect(page.getByRole('button', { name: /12月10日/ })).toBeVisible()
  })
})

test('装好后断网也能打开，三套主题都能用', async ({ page, context, browserName }) => {
  test.skip(browserName === 'webkit', 'Playwright 的 WebKit 断网时不走离线缓存')
  await open(page)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await openWith(page, withTheme('lotus'))
  await context.setOffline(true)
  await page.reload()
  await unlock(page)
  await expect(page.getByRole('slider')).toBeVisible()
  await tab(page, '我的')
  await page.getByRole('button', { name: '月白' }).click()
  await page.getByRole('button', { name: '使用月白' }).click()
  await page.getByRole('button', { name: '返回' }).click()
  await tab(page, '日历')
  await expect(page.locator('[data-month="2026-12-01"]')).toBeVisible()
})
