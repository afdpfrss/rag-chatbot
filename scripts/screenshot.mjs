// 画面のスクリーンショットを撮る。
//   PLAYWRIGHT=playwright の場所 [URL=公開URL] node scripts/screenshot.mjs
// 既定はローカルのサーバー(4315)。システムの Google Chrome を使う(ブラウザのダウンロード不要)。
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright')
const url = process.env.URL ?? 'http://127.0.0.1:4315/'
const browser = await chromium.launch({ channel: 'chrome' })
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
const page = await ctx.newPage()
await page.goto(url)
await page.waitForFunction(() => document.getElementById('meta').textContent.includes('LLM'))
await page.waitForTimeout(1500)
await page.screenshot({ path: 'docs/images/hero-desktop.png' })
await page.evaluate(() => document.getElementById('faq').scrollIntoView())
await page.waitForTimeout(1200)
await page.screenshot({ path: 'docs/images/faq-desktop.png' })
const questions = ['在宅勤務は週に何日までできますか?', '加湿器のE4エラーの意味は?']
for (const q of questions) {
  await page.fill('#input', q)
  await page.click('#send')
  await page.waitForFunction(() => !document.getElementById('send').disabled, null, { timeout: 120000 })
}
await page.locator('details.src summary').first().click()
await page.evaluate(() => document.getElementById('chat').scrollIntoView())
await page.waitForTimeout(800)
await page.screenshot({ path: 'docs/images/chat-desktop.png' })
await page.click('#theme')
await page.waitForTimeout(500)
await page.screenshot({ path: 'docs/images/chat-dark-desktop.png' })
await page.evaluate(() => scrollTo(0, 0))
await page.setViewportSize({ width: 390, height: 800 })
await page.waitForTimeout(1200)
await page.waitForTimeout(600)
await page.screenshot({ path: 'docs/images/hero-mobile.png' })
await page.evaluate(() => document.getElementById('chat').scrollIntoView())
await page.waitForTimeout(600)
await page.screenshot({ path: 'docs/images/chat-mobile.png' })
await browser.close()
console.log('docs/images/ に保存しました')
