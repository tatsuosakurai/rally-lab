const assert = require('node:assert/strict')
const { pathToFileURL } = require('node:url')
const { chromium } = require('playwright-core')

async function testRacketFrame(page) {
  const cases = await page.evaluate(() => [48, 39.56, 15 / .32].map(distance => {
    const frame = createRacketFrame(THREE, distance, distance === 15 / .32)
    frame.updateMatrixWorld()
    let bottom = Infinity, tip = -Infinity, radius = 0
    const point = new THREE.Vector3()
    frame.traverse(node => {
      if (!node.isMesh) return
      const vertices = node.geometry.attributes.position
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices,i).applyMatrix4(node.matrixWorld)
        bottom = Math.min(bottom,point.y)
        tip = Math.max(tip,point.y)
        radius = Math.max(radius,Math.abs(point.x))
      }
    })
    const strings = frame.getObjectByName('strings').geometry.attributes.position
    const mains = new Set(), crosses = new Set()
    for (let i = 0; i < strings.count; i += 2) {
      const x = strings.getX(i), y = strings.getY(i)
      if (x === strings.getX(i+1) && y !== strings.getY(i+1)) mains.add(x)
      if (y === strings.getY(i+1) && x !== strings.getX(i+1)) crosses.add(y)
    }
    return {distance,bottom,tip,radius,mains:mains.size,crosses:crosses.size}
  }))
  for (const {distance,bottom,tip,radius,mains,crosses} of cases) {
    assert.ok(Math.abs(tip-19) < .05, '先端が軌跡の位置と一致する')
    assert.ok(radius > 14 && radius < 15, '面の幅は28〜30cm')
    assert.ok(bottom <= 17-distance && bottom > 14-distance, '二股の根元が柄の上端に収まる')
    assert.deepEqual([mains,crosses], [16,19], 'ガットは縦16本・横19本')
  }
}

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
  await testRacketFrame(page)
  const model = page.locator('#model')
  assert.ok(await model.evaluate(el => !!el.getContext('webgl2')))
  assert.equal(await page.inputValue('#scrub'), '-0.5')
  assert.match(await page.textContent('#motion-phase'), /スプリットステップ/)
  await page.click('[data-view="grip"]')
  const eastern = await model.screenshot()
  await page.click('[data-time="load"]')
  const beforeHit = await model.screenshot()
  await page.click('[data-time="hit"]')
  assert.equal(await page.getAttribute('[data-view="grip"]','aria-pressed'),'true')
  assert.ok(!beforeHit.equals(await model.screenshot()),'握りの拡大中も打点前から手首が動く')
  await page.click('#replay')
  await page.waitForFunction(() => Number(document.querySelector('#scrub').value) < .6)
  assert.equal(await page.getAttribute('[data-view="grip"]','aria-pressed'),'true')
  await scrub(-.5)
  await page.check('#fore-grip [value=semi]')
  assert.match(await page.textContent('#grip-name'), /セミウエスタン/)
  assert.ok(!eastern.equals(await model.screenshot()))
  await page.click('[data-view="angle"]')
  await page.click('#replay')
  await page.waitForFunction(() => document.querySelector('#motion-phase').textContent === '1歩目')
  await page.waitForFunction(() => document.querySelector('#motion-phase').textContent === '2歩目')
  await page.waitForFunction(() => document.querySelector('#scrub').value === '2')
  assert.equal(await page.textContent('#motion-phase'),'構え')
  await page.click('[data-time="hit"]')
  assert.equal(await page.inputValue('#scrub'),'0.6')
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
      await page.check('#hands [value=two]')
      await page.click('[data-view="front"]')
      await scrub(.6)
      const contact = await model.screenshot()
      await scrub(1)
      assert.ok(!contact.equals(await model.screenshot()),'両手バックの打点から振り抜く')
      await scrub(.6)
      assert.ok(contact.equals(await model.screenshot()),'巻き戻しても両手バックの姿勢が変わらない')
      await page.check('#hands [value=one]')
      await visible()
    }
    for (const style of await page.locator('#style input').all()) {
      await style.check()
      await scrub(-.4)
      assert.match(await page.textContent('#weight'), /浮く/)
      await page.click('[data-view="diagram"]')
      await page.waitForSelector('#diagram svg')
      await scrub(0)
      await scrub(1.5)
      await page.click('[data-view="grip"]')
      assert.ok((await page.textContent('#grip-name')).length > 0)
      await page.click('[data-view="angle"]')
      await scrub(.76)
      assert.ok(await model.isVisible(), name)
      assert.ok((await page.textContent('#explain')).length > 5)
      assert.ok(await page.evaluate(() => document.querySelectorAll('canvas').length === 1))
    }
  }
  await page.evaluate(() => localStorage.setItem('loose-forehand',JSON.stringify({hand:'left'})))
  await page.reload()
  await visible()
  await page.click('[data-view="front"]')
  const frontReady = await model.screenshot()
  await scrub(.4)
  assert.equal(await page.getAttribute('[data-view="front"]','aria-pressed'),'true')
  assert.notDeepEqual(await model.screenshot(),frontReady)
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
