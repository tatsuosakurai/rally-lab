// 実際の WebGL 描画とポインター入力を確認するため、Node単体のテストとは分ける。
const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

async function checkCourt(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 740 })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.setDefaultTimeout(12000)
  await page.goto(pathToFileURL('index.html').href)
  const read = fn => page.evaluate(fn)
  const click = selector => page.click(selector)
  const finish = () => page.waitForFunction(() => phase !== 'flight')
  const set = (selector, value) => page.locator(selector).evaluate((el, n) => {
    el.value = n
    el.dispatchEvent(new Event('input'))
  }, value)
  async function tap(x, y) {
    const pos = await page.evaluate(q => {
      const pt = new DOMPoint(...project(q)).matrixTransform(court.getScreenCTM())
      return [pt.x, pt.y]
    }, [x, y])
    if (width < 740) await page.touchscreen.tap(...pos)
    else await page.mouse.click(...pos)
  }
  assert.ok(await read(() => engine && !$('world').hidden && $('world').getContext('webgl2') !== null))
  const ball = await read(() => {
    const gl = $('world').getContext('webgl2')
    function sample(elapsed) {
      const { center: [x, y], radius } = engine.draw({
        players: p, starts: p, focus: p[role], position: [360, 250], origin: [800, 135],
        moving: true, height: 70, elapsed, toss: 1
      }, settings)
      const scale = gl.drawingBufferHeight / 500
      const r = Math.floor(radius * scale * .65)
      const pixels = new Uint8Array(4 * (2*r+1) ** 2)
      gl.readPixels(Math.round(gl.drawingBufferWidth/2 + (x-450)*scale)-r, Math.round((500-y)*scale)-r,
        2*r+1, 2*r+1, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
      return pixels
    }
    // 同じ位置・同じ光で時刻だけを変え、球の移動と縫い目の回転を切り分ける。
    const a = sample(.35), b = sample(.52)
    render()
    return {
      rotating: a.some((n,i) => Math.abs(n-b[i]) > 40),
      shaded: new Set(a.filter((n,i) => i%4 === 1)).size > 4,
      covered: !!court.querySelector('circle[fill="#eeff29"]')
    }
  })
  assert.deepEqual(ball, { rotating: true, shaded: true, covered: false }, '陰影と回転のある球体を平面の丸で覆わない')
  assert.ok(await read(() => document.documentElement.scrollWidth <= innerWidth))
  assert.ok(await read(() => $('go').getBoundingClientRect().bottom <= innerHeight))
  await click('#adjust')
  await set('#yaw', 27)
  await set('#pitch', 32)
  await set('#zoom', 93)
  await click('#adjust')
  assert.ok(await read(() => [[70,74],[830,426],[450,250]].every(q => D(q, unproject(...project(q))) < .001)))
  await tap(115, 320)
  assert.ok(await read(() => D(p[0],[115,320]) < 6), '回転後の自陣で待機位置を選べる')
  await page.selectOption('#scenario', 'short')
  await tap(620, 180)
  assert.ok(await read(() => D(rally().land,[620,180]) < 9), '回転後も相手コートを押して浅い球を選べる')
  await click('#top')
  assert.ok(await read(() => $('world').hidden && D(rally().land,[620,180]) < 9))
  await click('#wide')
  await click('#overview')
  await click('#track')
  await click('#slow')
  assert.ok(await read(() => settings.follow && $('rate').value === '0.5'))
  await page.selectOption('#scenario', 'formation')
  await page.selectOption('#feed', 'ロブ')
  await click('#go')
  await page.waitForFunction(() => phase === 'flight' && flight > .08)
  await click('#top')
  await click('#wide')
  await finish()
  assert.ok(await read(() => phase === 'ready' && count === 3 && !$('world').hidden))
  await click('#overview')
  await click('#slow')
  await page.selectOption('#mode', '並行陣')
  await click('#front')
  await tap(420, 170)
  await click('#go')
  await finish()
  assert.ok(await read(() => phase === 'point' && mark?.to && court.textContent.includes('次はここ')), '失点後の立ち位置が見える')
  await click('#retry')
  assert.ok(await read(() => phase === 'ready' && score.join() === '0,1' && !mark))
  await click('#reset')
  await click('#go')
  await finish()
  assert.ok(await read(() => !court.innerHTML.includes('NaN') && !$('go').disabled))
  assert.deepEqual(errors, [])
  await page.close()
  console.log(width + 'x' + height + ' WebGL passed')
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
  try {
    await checkCourt(browser, 390, 844)
    await checkCourt(browser, 1280, 720)
    const page = await browser.newPage()
    await page.route('**/three.min.js', route => route.abort())
    await page.goto(pathToFileURL('index.html').href)
    assert.ok(await page.evaluate(() => !engine && $('world').hidden && court.querySelector('polygon')))
    console.log('SVG fallback passed')
  } finally {
    await browser.close()
  }
}
main().catch(error => { console.error(error); process.exitCode = 1 })
