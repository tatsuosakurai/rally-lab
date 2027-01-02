const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

async function testDemo(browser) {
  const page = await browser.newPage({viewport:{width:390,height:844}})
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.route('https://**', route => route.abort())
  const url = pathToFileURL('strokes/index.html').href + '#learn'
  const visible = () => page.waitForSelector('#model:visible')
  const scrub = value => page.locator('#scrub').evaluate((slider,v) => {
    slider.value = v
    slider.dispatchEvent(new Event('input'))
  }, value)
  await page.goto(url)
  await visible()
  const model = page.locator('#model')
  assert.ok(await model.evaluate(el => !!el.getContext('webgl2')))
  await scrub(.4)
  assert.match(await page.textContent('#weight'),/右足/)
  const ready = await model.screenshot()
  await scrub(.6)
  assert.match(await page.textContent('#weight'),/左足/)
  assert.ok(!ready.equals(await model.screenshot()))
  await scrub(.69)
  const follow = await model.screenshot()
  await scrub(1)
  await page.click('[data-view="side"]')
  await scrub(.69)
  await page.click('[data-view="angle"]')
  assert.ok(follow.equals(await model.screenshot()), '巻き戻して同じ視点に戻すとラケットの向きも同じ')
  await scrub(.6)
  await page.click('[data-view="diagram"]')
  assert.ok(await page.isVisible('#diagram svg'))
  await page.click('[data-view="rear"]')
  assert.equal(await page.inputValue('#scrub'),'0.6')
  await page.click('#replay')
  await page.waitForFunction(() => Number(document.querySelector('#scrub').value) < .5)
  await scrub(.7)
  await page.check('#stance [value=open]')
  await scrub(.6)
  assert.match(await page.textContent('#weight'),/右足/)
  await page.setViewportSize({width:1280,height:850})
  for (const name of ['forehand','backhand','volley','serve','return','lob','smash']) {
    await page.check('#stroke [value=' + name + ']')
    await visible()
    if (name === 'backhand') {
      await page.check('#hands [value=one]')
      await visible()
    }
    for (const style of await page.locator('#style input').all()) {
      await style.check()
      await scrub(.76)
      assert.ok(await model.isVisible(), name)
      assert.ok((await page.textContent('#explain')).length > 5)
      assert.ok(await page.evaluate(() => document.querySelectorAll('canvas').length === 1))
    }
  }
  await page.evaluate(() => localStorage.setItem('loose-forehand',JSON.stringify({hand:'left'})))
  await page.reload()
  await visible()
  await scrub(.4)
  assert.match(await page.textContent('#weight'),/左足/)
  await model.evaluate(el => el.getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await page.waitForSelector('#diagram svg')
  await page.route('**/three.min.js', route => route.abort())
  await page.reload()
  await page.waitForSelector('#diagram svg')
  await scrub(.4)
  assert.ok(await page.isHidden('#views'))
  assert.deepEqual(errors,[])
  console.log('見本7種目、打ち方、体重移動、利き手、再生・視点、図解への切替を確認')
}

async function main() {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']})
  try { await testDemo(browser) } finally { await browser.close() }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
