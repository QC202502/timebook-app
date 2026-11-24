// Set LEDGER_TEST_URL to an isolated production build; the test supplies a synthetic day.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'

const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_MODULE || 'playwright')
const base = new URL(process.env.LEDGER_TEST_URL || 'about:blank')
assert.ok(base.hostname === '127.0.0.1' && base.port && !['8786', '8788'].includes(base.port), 'Use an isolated loopback instance')
const date = '2030-01-02'
const initial = await (await fetch(new URL('/api/ledger', base))).json()
assert.equal(initial.records.length, 0, 'Use an empty test ledger')
const rows = Array.from({ length: 720 }, (_, i) => ({
  id: 'motion-' + i, start: i * 2, end: i * 2 + 2, date, activity: '合成活动 ' + i,
  category: initial.categories[0].id, activitySource: 'custom', secondaryId: null, secondaryIds: [],
  project: '', note: '', approximate: false,
}))
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/api/ledger', route => route.fulfill({ json: { ...initial, records: rows } }))
  await page.route('**/api/codex-**', route => route.fulfill({ status: 503, json: { error: '测试中未启用来源' } }))
  await page.goto(new URL('/today?mode=real&view=timeline&date=' + date, base).href)
  await page.locator('[data-record-id="motion-300"]').waitFor({ state: 'attached' })
  const track = page.locator('[data-hour="10"] .hour-track')
  await track.scrollIntoViewIfNeeded()
  const box = await track.boundingBox(), x = box.x + 3, y = box.y + 25
  await page.mouse.move(x, y)
  await page.waitForTimeout(250)
  await page.evaluate(() => {
    window.dragTest = { frames: [], shift: 0, longTasks: 0 }
    const state = window.dragTest
    new PerformanceObserver(list => { state.longTasks += list.getEntries().length }).observe({ type: 'longtask' })
    new PerformanceObserver(list => { for (const e of list.getEntries()) state.shift += e.value }).observe({ type: 'layout-shift' })
    let last
    const frame = now => {
      if (last !== undefined) state.frames.push(now - last)
      last = now
      state.frameId = requestAnimationFrame(frame)
    }
    state.frameId = requestAnimationFrame(frame)
  })
  await page.mouse.down()
  for (let i = 0; i < 150; i++) await page.mouse.move(x + (box.width - 10) * (i % 75) / 75, y + Math.floor(i / 75) * 6)
  await page.mouse.up()
  await page.locator('.new-entry-note').getByText(/已选/).waitFor()
  await page.waitForTimeout(60)
  const sample = await page.evaluate(() => {
    const { frames, frameId, shift, longTasks } = window.dragTest
    cancelAnimationFrame(frameId)
    frames.sort((a, b) => a - b)
    return { frames: frames.length, p95: frames[Math.floor(frames.length * .95)], max: frames.at(-1), shift, longTasks }
  })
  assert.ok(sample.frames > 50)
  console.log('720 records, 150 pointer moves and release', sample)
  const committed = await page.locator('.new-entry-note').innerText()
  await page.mouse.move(x + 10, y); await page.mouse.down(); await page.mouse.move(x + 150, y, { steps: 8 })
  await page.keyboard.press('Escape'); await page.mouse.up()
  assert.equal(await page.locator('.new-entry-note').innerText(), committed)
  for (const [width, colorScheme, reducedMotion] of [[320, 'light', 'no-preference'], [390, 'dark', 'reduce'], [901, 'dark', 'no-preference'], [1440, 'light', 'reduce']]) {
    await page.setViewportSize({ width, height: 850 })
    await page.emulateMedia({ colorScheme, reducedMotion })
    const navigation = page.getByRole('navigation', { name: '主导航' })
    const tabs = navigation.getByRole('button')
    for (const index of [...Array(await tabs.count()).keys()].reverse()) {
      await tabs.nth(index).click()
      assert.equal(await tabs.nth(index).getAttribute('aria-current'), 'page')
      const extraWidth = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      assert.ok(extraWidth <= 1, 'Page overflows at ' + width)
    }
    const share = page.getByRole('button', { name: /分享图片/ })
    await share.click()
    await page.locator('.day-share-dialog[open]').waitFor()
    if (reducedMotion === 'reduce') assert.equal(await page.evaluate(() => document.getAnimations().length), 0)
    await page.keyboard.press('Escape')
    await page.waitForFunction(() => !document.querySelector('dialog[open]'))
    assert.ok(await share.evaluate(el => el === document.activeElement))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
