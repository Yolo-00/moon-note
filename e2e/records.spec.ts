import { expect, test, type Page } from '@playwright/test'
import { openEmpty, openWith, tab, unlock } from './helpers'

const add = async (page: Page, kind: string) => {
  await page.getByRole('button', { name: '添加记录' }).first().click()
  await page
    .getByRole('dialog')
    .getByRole('radio', { name: kind })
    .or(page.getByRole('dialog').getByRole('button', { name: kind, exact: true }))
    .first()
    .click()
}
const save = async (page: Page) => {
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
}
const choose = (page: Page, group: string, name: string) =>
  page
    .getByRole('dialog')
    .getByRole('radiogroup', { name: group })
    .locator('label, button')
    .filter({ hasText: new RegExp(`^${name}$`) })
    .click()

test('八种记录都能加，当天列表里都看得到', async ({ page }) => {
  await openEmpty(page)
  await add(page, '经期')
  await choose(page, '12月10日的经量', '中')
  await choose(page, '12月10日的痛经程度', '轻微')
  await save(page)
  await add(page, '亲密')
  await page.getByRole('dialog').getByText('避孕套', { exact: true }).click()
  await page.getByLabel('备注').fill('亲密的备注')
  await save(page)
  await add(page, '症状')
  await page.getByRole('dialog').getByText('头痛', { exact: true }).click()
  await save(page)
  await add(page, '心情')
  await choose(page, '心情', '很好')
  await save(page)
  await add(page, '随手记')
  await page.getByLabel('内容').fill('今天吃了火锅')
  await save(page)
  await add(page, '体重')
  await page.getByLabel('体重，单位 kg').fill('52.1')
  await save(page)
  await add(page, '体温')
  await page.getByLabel('体温，单位 ℃').fill('36.42')
  await save(page)
  await add(page, '试纸')
  await choose(page, '试纸结果', '阳性')
  await save(page)

  for (const text of ['亲密的备注', '头痛', '很好', '今天吃了火锅', '52.1 kg', '36.42 ℃']) {
    await expect(page.getByText(text).first()).toBeVisible()
  }
  await expect(page.getByText('+ 试纸阳性')).toBeVisible()
  // 重新打开还在
  await page.reload()
  await unlock(page)
  await expect(page.getByText('今天吃了火锅')).toBeVisible()
})

test('修改、删除，删错了能撤销', async ({ page }) => {
  await openWith(page)
  await page.getByRole('button', { name: /晚上和朋友吃饭/ }).click()
  await page.getByLabel('备注').fill('改过的备注')
  await page.getByRole('button', { name: '保存修改' }).click()
  await expect(page.getByText('改过的备注')).toBeVisible()
  await page.getByRole('button', { name: /改过的备注/ }).click()
  await page.getByRole('button', { name: '删除', exact: true }).click()
  await page.getByRole('button', { name: '删除', exact: true }).last().click()
  await expect(page.getByText('改过的备注')).toHaveCount(0)
  await page.getByRole('button', { name: '撤销' }).click()
  await expect(page.getByText('改过的备注')).toBeVisible()
})

test('写到一半被打断，重新打开能接着写', async ({ page }) => {
  await openWith(page)
  await add(page, '随手记')
  await page.getByLabel('内容').fill('写到一半')
  await page.waitForTimeout(1200)
  await page.reload()
  await unlock(page)
  await page.getByRole('button', { name: '继续写' }).click()
  await expect(page.getByLabel('内容')).toHaveValue('写到一半')
  await save(page)
  await expect(page.getByText('写到一半')).toBeVisible()
})

test('没保存就关，会先问；返回键和取消一样', async ({ page }) => {
  await openWith(page)
  await add(page, '随手记')
  await page.getByLabel('内容').fill('不想丢')
  await page.getByText('取消', { exact: true }).click()
  await page.getByRole('button', { name: '继续填写' }).click()
  await expect(page.getByLabel('内容')).toHaveValue('不想丢')
  await page.goBack()
  await page.getByRole('button', { name: '放弃内容' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await tab(page, '我的')
  await page.getByRole('button', { name: /^记录类型/ }).click()
  await expect(page.getByText('一直显示')).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('button', { name: '导出备份' })).toBeVisible()
})

test('保存失败时内容留在原处', async ({ page }) => {
  await openWith(page)
  await add(page, '随手记')
  await page.getByLabel('内容').fill('不能丢的内容')
  await page.evaluate(() => {
    IDBObjectStore.prototype.put = () => {
      throw new DOMException('满了', 'QuotaExceededError')
    }
  })
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByRole('button', { name: '再试一次' })).toBeVisible()
  await expect(page.getByLabel('内容')).toHaveValue('不能丢的内容')
})

test('查询：按类型、关键词找，找不到有说明', async ({ page }) => {
  await openWith(page)
  await tab(page, '查询')
  await page.getByLabel('搜索备注、症状、随手记').fill('火锅')
  await expect(page.getByText('找到 1 条')).toBeVisible()
  await page.getByLabel('搜索备注、症状、随手记').fill('没有这个词')
  await expect(page.getByText('没有找到相关记录')).toBeVisible()
  await page.getByRole('button', { name: '查看全部记录' }).click()
  await page.getByRole('button', { name: '亲密', exact: true }).click()
  await expect(page.getByText('找到 5 条')).toBeVisible()
})

test('统计：数字对，周期能排除', async ({ page }) => {
  await openWith(page)
  await tab(page, '统计')
  await expect(page.getByText('28.3')).toBeVisible()
  await page.getByRole('button', { name: /9月9日/ }).click()
  await page.getByText('不计入平均').first().click()
  await page.getByRole('button', { name: '保存', exact: true }).click()
  await expect(page.getByText('28.0')).toBeVisible()
})

test('隐藏的类型不再出现，暂停后不预测', async ({ page }) => {
  await openWith(page)
  await tab(page, '我的')
  await page.getByRole('button', { name: /^记录类型/ }).click()
  await page.getByText('亲密', { exact: true }).click()
  await page.getByRole('button', { name: '返回' }).click()
  await page.getByRole('button', { name: /^暂停预测/ }).click()
  await page.getByRole('radio', { name: '怀孕' }).click()
  await page.getByRole('button', { name: '暂停预测', exact: true }).click()
  await page.getByRole('button', { name: '返回' }).click()
  await tab(page, '日历')
  await expect(page.getByRole('button', { name: '亲密', exact: true })).toHaveCount(0)
  await expect(page.getByText('易孕期', { exact: true })).toHaveCount(0)
})
