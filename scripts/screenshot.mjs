// 画面のスクリーンショットを撮る(サーバーを 4315 で起動してから)。
//   PLAYWRIGHT=playwright の場所 node scripts/screenshot.mjs
// システムの Google Chrome を使う(ブラウザのダウンロード不要)。
const { chromium } = await import(process.env.PLAYWRIGHT ?? 'playwright')
const url = process.env.URL ?? 'http://127.0.0.1:4315/'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1100, height: 1320 } })
await page.goto(url)
await page.waitForFunction(() => document.getElementById('meta').textContent.includes('LLM'))
const questions = ['在宅勤務は週に何日までできますか?', '出張の宿泊費の上限は?', '加湿器のE4エラーの意味は?', '会社の社長の名前は?']
for (const q of questions) {
  await page.fill('#input', q)
  await page.click('#send')
  await page.waitForFunction(() => !document.getElementById('send').disabled, null, { timeout: 120000 })
}
await page.locator('details.src summary').first().click()
await page.screenshot({ path: `docs/images/${process.env.OUT ?? 'chat'}-desktop.png` })
await page.setViewportSize({ width: 390, height: 800 })
await page.screenshot({ path: `docs/images/${process.env.OUT ?? 'chat'}-mobile.png`, fullPage: false })
await browser.close()
console.log('docs/images/ に保存しました')
