import { dshTest } from './dsh.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { PNG } from 'pngjs'
import { server, integration } from './fixture.mjs'
import { extensionTest } from './extension.mjs'
import { providerTest } from './providers.mjs'
import { controls, chart, start, end, unknown } from './stream-sample.mjs'

const staticDemo = pathToFileURL(resolve('demo/dist/index.html')).href
async function sdk(browser, site) {
  const page = await browser.newPage({ viewport: { width: 370, height: 820 } })
  page.setDefaultTimeout(6500)
  const errors = [],
    called = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (req) => {
    if (!req.url().startsWith(site.url + '/')) called.push(req.url())
  })
  await page.goto(site.url + '/host')
  const frame = page.frameLocator('#host iframe').first()
  const begin =
    'Hello\n\n\x60\x60\x60openblocks\nconst [name,setName]=useState(""); const [n,set]=useValue("n",2);return <Stack><Input label="Name" value={name} onChange={setName}/><Button onClick={()=>set(x=>x+1)}>More {n}</Button>'
  await page.evaluate((source) => {
    window.check = { errors: [], states: [] }
    window.ui = OpenBlocksUI.mount(document.querySelector('main'), {
      messageId: 'A',
      locale: 'en',
      workerURL: '/worker.js',
      onState: (s) => check.states.push(s),
      onError: (e, id) => check.errors.push({ e, id }),
      components: { Greet: 'return <b>Hello {props.name}</b>' },
    })
    ui.update('Pure **Markdown**')
    if (document.querySelector('iframe') || !document.querySelector('strong'))
      throw Error('Unexpected plain-text render')
    ui.update(source, { streaming: true })
  }, begin)
  await frame.getByRole('button', { name: 'More 2' }).click()
  await frame.getByText('More 3').waitFor()
  const field = frame.getByRole('textbox', { name: 'Name' })
  await field.fill('Jess')
  await field.press('ArrowLeft')
  await page.evaluate(() => {
    window.original = document.querySelector('iframe')
    window.input = original.contentDocument.querySelector('input')
    for (const text of [
      '<Greet na',
      'me={name}/>',
      '</Stack>',
      '\n\x60\x60\x60\nMore text\n',
      '\x60\x60\x60openblocks\n',
      'const [n]=useValue("n",2);return <b>{n*4}</b>\n\x60\x60\x60',
    ])
      ui.append(text)
    ui.finish()
  })
  await frame.getByText('Hello Jess').waitFor()
  await page.frameLocator('iframe').last().getByText('12', { exact: true }).waitFor()
  const state = await page.evaluate(() => ({
    same:
      original === document.querySelector('iframe') &&
      input === original.contentDocument.querySelector('input'),
    focus: input === original.contentDocument.activeElement,
    cursor: input.selectionStart,
    sandbox: original.getAttribute('sandbox'),
    errors: check.errors,
  }))
  assert.deepEqual(state, {
    same: true,
    focus: true,
    cursor: 3,
    sandbox: 'allow-same-origin',
    errors: [],
  })
  await page.evaluate(() => ui.appearance({ theme: 'dark', palette: { accent: '#22dd88' } }))
  assert.equal(
    await field.evaluate((e) => getComputedStyle(e).getPropertyValue('--accent').trim()),
    '#22dd88',
  )
  await page.evaluate((src) => ui.update(src, { messageId: 'B', streaming: true }), begin)
  await frame.getByText('More 2').waitFor()
  assert.equal(await field.inputValue(), '')
  await page.evaluate(() => ui.finish())
  const partial = page.getByText(/last working controls/)
  await partial.waitFor()
  await frame.getByText('More 2').click()
  await frame.getByText('More 3').waitFor()
  await page.evaluate(
    (src) => ui.update(src, { messageId: 'recover', streaming: true }),
    start + controls,
  )
  await frame.getByRole('slider').press('ArrowRight')
  await frame.getByText('45', { exact: true }).waitFor()
  await page.evaluate((tail) => {
    ui.append(tail)
    ui.finish()
  }, unknown + end)
  await partial.waitFor()
  await frame.getByRole('slider').press('ArrowRight')
  await frame.getByText('60', { exact: true }).waitFor()
  await page.evaluate((src) => ui.update(src, { streaming: false }), start + controls + chart + end)
  await partial.waitFor({ state: 'hidden' })
  await frame.locator('svg rect').nth(3).waitFor()
  await frame.getByRole('button', { name: '拿铁' }).click()
  await frame.getByText('88', { exact: true }).waitFor()
  await frame.getByRole('switch').check()
  await frame.getByText('96', { exact: true }).waitFor()
  assert.equal(await frame.locator('svg rect').nth(1).getAttribute('fill'), '#4f46e5')
  assert.equal(await frame.locator('svg').first().getAttribute('viewBox'), '0 0 320 130')
  await page.evaluate(
    (src) => ui.update(src, { messageId: 'broken', streaming: false }),
    start + controls + unknown + end,
  )
  await page.getByText('This interactive section could not run.').waitFor()
  assert.equal(await frame.getByRole('slider').count(), 0)
  await page.evaluate(() => {
    ui.update(
      '\x60\x60\x60openblocks\n<Stack><img src="https://example.invalid/tracker" alt="Description"/><input type="password" /></Stack>\n\x60\x60\x60',
      { messageId: 'C' },
    )
  })
  await frame.getByText('Description').waitFor()
  assert.equal(await frame.locator('input').getAttribute('type'), 'text')
  assert.equal(await frame.locator('img').count(), 0)
  await page.evaluate(() =>
    ui.update('\x60\x60\x60openblocks\n<script>alert(1)</script>\n\x60\x60\x60', { messageId: 'E' }),
  )
  await page.waitForFunction(() => check.errors.some((x) => x.e === 'Unsupported element'))
  await page.evaluate(() => {
    ui.dispose()
    ui.dispose()
  })
  assert.equal(await page.locator('iframe').count(), 0)
  assert.deepEqual(errors, [])
  assert.deepEqual(called, [])
  await page.close()
  console.log(
    '✓ DOM SDK · strict worker CSP, streamed focus, custom component, theme, message reset, fallback, disposal',
  )
}
async function responsiveGroups(browser, site) {
  // The chat column can change size while the top-level viewport stays fixed.
  const page = await browser.newPage({ viewport: { width: 960, height: 760 } })
  page.setDefaultTimeout(6500)
  await page.goto(site.url + '/host')
  const source =
    start +
    `const [n,set]=useState(1)
    return <Stack panel>
      <Row gap={8}>{["Sleep","Movie","Home","Study","Away"].map((label,i)=>
        <Button key={label} onClick={()=>set(i+1)}>{label}</Button>)}</Row>`
  await page.evaluate((src) => {
    const host = document.querySelector('#host')
    host.style.width = '320px'
    window.ui = OpenBlocksUI.mount(host, { workerURL: '/worker.js' })
    ui.update(src, { streaming: true })
  }, source)
  const frame = page.frameLocator('#host iframe')
  const third = frame.getByRole('button', { name: 'Home' })
  await third.click()
  await page.evaluate((tail) => {
    ui.append(tail)
    ui.finish()
  }, `<Grid min={118}>{[1,2,3,4,5].map(i=><Metric key={i} label={"Item "+i} value={i*n}/>)}</Grid></Stack>` + end)
  await frame.getByText('15', { exact: true }).waitFor()
  const rowCount = (selector) =>
    frame
      .locator(selector)
      .evaluateAll((nodes) => new Set(nodes.map((node) => node.getBoundingClientRect().top)).size)
  for (const [width, rows] of [
    [320, 3],
    [720, 1],
    [480, 2],
    [320, 3],
  ]) {
    await page.locator('#host').evaluate((el, w) => {
      el.style.width = w + 'px'
    }, width)
    await page.waitForFunction(
      (w) => document.querySelector('iframe').contentWindow.innerWidth === w,
      width,
    )
    assert.equal(await rowCount('.ui-metric'), rows)
    assert.equal((await rowCount('.ui-btn')) === 1, width !== 320)
    assert.ok(await third.evaluate((el) => el.ownerDocument.activeElement === el))
    assert.ok(await frame.locator('#ob-root').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await frame.getByRole('button', { name: 'Study' }).press('Enter')
  await frame.getByText('20', { exact: true }).waitFor()
  await page.evaluate(
    (code) => {
      ui.appearance({ theme: 'light' })
      ui.update(code, { messageId: 'contrast', streaming: false })
    },
    start +
      `return <Stack style={{background:"#0d111a"}}>
    <Heading>Challenge</Heading><Caption>Pick a prediction</Caption>
    <Box style={{backgroundColor:"#fff"}}><Text>Paper</Text></Box>
    <span style={{color:"#bbddff"}}>Custom</span>
  </Stack>` +
      end,
  )
  const color = (text) =>
    frame.getByText(text, { exact: true }).evaluate((el) => getComputedStyle(el).color)
  assert.equal(await color('Challenge'), 'rgb(246, 246, 247)')
  assert.equal(await color('Pick a prediction'), 'rgb(181, 181, 185)')
  assert.equal(await color('Paper'), 'rgb(25, 26, 29)')
  assert.equal(await color('Custom'), 'rgb(187, 221, 255)')
  await page.close()
  console.log('✓ Responsive groups · streaming, wrapping, grid columns and focus at fixed viewport')
}
async function gallery(browser) {
  const page = await browser.newPage({
    locale: 'zh-CN',
    colorScheme: 'light',
    viewport: { width: 1090, height: 960 },
  })
  page.setDefaultTimeout(6500)
  const issues = [],
    requests = []
  page.on('pageerror', (e) => issues.push(e.message))
  await page.route(/^https?:/, (route) => {
    requests.push(route.request().url())
    return route.abort()
  })
  await page.goto(staticDemo)
  const footer = page.locator('.ob-project-links')
  const links = footer.locator('a')
  const buttons = await links.evaluateAll((items) =>
    items.map((a) => [a.innerText.trim(), a.href, a.target, a.rel, !!a.querySelector('svg')]),
  )
  assert.deepEqual(buttons, [
    [
      'XiaoDuoYa/openblocks-ui',
      'https://github.com/XiaoDuoYa/openblocks-ui',
      '_blank',
      'noopener noreferrer',
      true,
    ],
    ['@xiaoduoya_', 'https://x.com/xiaoduoya_', '_blank', 'noopener noreferrer', true],
    ['heyxiaoduo.xyz', 'https://heyxiaoduo.xyz/', '_blank', 'noopener noreferrer', true],
  ])
  async function checkLinks(rows) {
    const rects = await links.evaluateAll((items) =>
      items.map((a) => {
        const r = a.getBoundingClientRect()
        return [r.left, r.top, r.right, r.bottom, innerWidth, innerHeight]
      }),
    )
    assert.equal(new Set(rects.map((r) => r[1])).size, rows)
    for (const [left, top, right, bottom, w, h] of rects)
      assert.ok(left >= 0 && top >= 0 && right <= w && bottom <= h)
    const body = await page.locator('.ob-history').boundingBox()
    assert.ok(body.y + body.height <= Math.min(...rects.map((r) => r[1])))
  }
  await checkLinks(1)
  // Fresh installs start in English, even in a Chinese browser.
  await page.getByText('Point cloud', { exact: true }).first().waitFor()
  assert.equal(await page.locator('html').getAttribute('lang'), 'en-US')
  await page.getByRole('button', { name: 'Language' }).click()
  await page.getByText('流动点云', { exact: true }).first().waitFor()
  await page.reload()
  await page.getByText('流动点云', { exact: true }).first().waitFor()
  const choose = async (id) => {
    const group = {
      shapes: 'creative',
      skyline: 'creative',
      contrast: 'creative',
      workshop: 'work',
      inbox: 'work',
      sprint: 'work',
      study: 'life',
      split: 'life',
      dough: 'life',
      light: 'learn',
      english: 'learn',
      daylight: 'learn',
    }[id]
    await page.locator('[data-group=' + group + ']').click()
    await page.locator('[data-choose=' + id + ']').click()
    await page.locator('[data-example=' + id + ']').waitFor()
    await page.frameLocator('iframe').first().locator('#ob-root > *').first().waitFor()
  }
  const a = page.frameLocator('iframe').first(),
    b = page.frameLocator('iframe').last()
  const fits = async () => {
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    )
    const broken = await page.locator('iframe').evaluateAll((frames) =>
      frames.flatMap((f) => {
        const doc = f.contentDocument
        const height = doc.querySelector('#ob-root')?.getBoundingClientRect().height
        const overflow =
          doc.body.scrollWidth > f.clientWidth + 1 || !height || Math.abs(f.clientHeight - height) > 1
        return overflow ? [[f.clientWidth, doc.body.scrollWidth, f.clientHeight, height]] : []
      }),
    )
    assert.deepEqual(broken, [])
    assert.ok(
      await page.locator('.ob-history').evaluate((host) => host.scrollWidth <= host.clientWidth + 1),
    )
  }
  await choose('shapes')
  for (const colorScheme of ['dark', 'light']) {
    await page.emulateMedia({ colorScheme })
    await page.waitForFunction(
      (theme) =>
        document.body.classList.contains(theme) &&
        document.querySelector('iframe').contentDocument.documentElement.dataset.theme === theme,
      colorScheme,
    )
  }
  const cloud = a.locator('svg.ui-cloud')
  await cloud.locator('path[d*="M"]').first().waitFor({ state: 'attached' })
  const bitmap = PNG.sync.read(await cloud.screenshot())
  let lit = 0
  for (let i = 0; i < bitmap.data.length; i += 4)
    if (bitmap.data[i + 1] > 95 || bitmap.data[i] > 95) lit++
  assert.ok(lit > 1000, 'Point cloud must paint visible particles')
  await a.getByText('暂停').click()
  const points = () =>
    cloud.locator('path').evaluateAll((paths) => paths.map((n) => n.getAttribute('d')).join(''))
  const previous = await points()
  await cloud.press('ArrowRight')
  await page.waitForTimeout(100)
  assert.notEqual((await points()) === previous, true)
  await a.getByText('三叶结').click()
  await a.getByText('银河').click()
  await page.locator('[data-action=source]').click()
  await page.locator('pre.ob-original').filter({ hasText: 'PointCloud' }).waitFor()
  await page.locator('[data-action=source]').click()
  await fits()
  await choose('skyline')
  await b.getByText('去看星星').click()
  await a.getByText('星鲸来了。').waitFor()
  await a.getByText('22:00').waitFor()
  assert.ok((await a.locator('animateTransform').count()) >= 2)
  await b.getByRole('switch').first().click()
  await a.getByText('夜幕降临').waitFor()
  await fits()
  await choose('workshop')
  const ticket = a.getByRole('slider').first()
  const range = await ticket.boundingBox()
  const cdp = await page.context().newCDPSession(page)
  const dragEvent = (type, value, buttons) =>
    cdp.send('Input.dispatchMouseEvent', {
      type,
      x: range.x + 8 + ((value - 80) / 220) * (range.width - 16),
      y: range.y + range.height / 2,
      button: 'left',
      buttons,
      clickCount: type === 'mouseMoved' ? 0 : 1,
    })
  await dragEvent('mouseMoved', 160, 0)
  await dragEvent('mousePressed', 160, 1)
  for (const price of [150, 140, 130, 120]) await dragEvent('mouseMoved', price, 1)
  await dragEvent('mouseReleased', 120, 0)
  await a.getByText('−¥450', { exact: true }).waitFor()
  await b.getByText('还差 6 人回本。').waitFor()
  await dragEvent('mousePressed', 120, 1)
  await dragEvent('mouseMoved', 160, 1)
  await dragEvent('mouseReleased', 160, 0)
  await a.getByText('¥270', { exact: true }).waitFor()
  await cdp.detach()
  await b.getByRole('slider').press('ArrowRight')
  await a.getByText('¥385', { exact: true }).waitFor()
  await a.getByRole('switch').click()
  await a.getByText('−¥115', { exact: true }).waitFor()
  await b.getByText('还差 1 人回本。').waitFor()
  await a.getByRole('slider').first().press('Home')
  await b.getByText(/满座也无法回本/).waitFor()
  await fits()
  await choose('light')
  await a.getByText('玻璃', { exact: true }).click()
  await a.getByText('41.8°').waitFor()
  await a.getByRole('slider').press('End')
  await a.getByText('全反射', { exact: true }).waitFor()
  const box = await a.locator('.ui-scene').boundingBox()
  await page.mouse.click(box.x + box.width / 2, box.y + box.height * 0.8)
  await a.getByText('折射', { exact: true }).waitFor()
  await fits()
  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: '切换主题' }).click()
  await choose('study')
  await a.getByRole('checkbox').first().check()
  await a.getByText('25%', { exact: true }).waitFor()
  await a.getByText('均衡复习').click()
  await a.getByText('20%', { exact: true }).waitFor()
  for (const topic of ['P4', 'M2', 'S1', 'PH2', 'PH3'])
    await a.getByRole('button', { name: topic, exact: true }).click()
  await a.getByText('选择一个科目，开始安排时间。').waitFor()
  await a.getByText('重置').click()
  await a.getByText('45 分钟', { exact: true }).first().waitFor()
  await fits()
  await page.getByRole('button', { name: 'Language' }).click()
  await a.getByText('Study planner').waitFor()
  await a.getByRole('slider').press('End')
  await a.getByText(/300/).first().waitFor()
  await fits()
  await page.setViewportSize({ width: 1024, height: 1000 })
  await choose('split')
  await b.getByText('¥216.00', { exact: true }).waitFor()
  await a.getByText('2 people', { exact: true }).click()
  await b.getByText('¥156.00', { exact: true }).waitFor()
  await a.getByRole('textbox').first().fill('216.01')
  await b.getByText('Everyone is even.').waitFor()
  await a.getByRole('textbox').first().fill('invalid')
  await b.getByText('Check the amounts above.').waitFor()
  await choose('dough')
  await a.getByRole('checkbox').first().check()
  await a.getByRole('slider').first().press('ArrowRight')
  await a.getByText(/1250/).first().waitFor()
  assert.equal(await a.getByRole('checkbox').first().isChecked(), false)
  await choose('sprint')
  await a.getByText('Over capacity').waitFor()
  await a.getByRole('switch', { name: 'Notifications' }).click()
  await a.getByText('Within capacity').waitFor()
  await fits()
  await choose('inbox')
  await a.getByText('62.5%', { exact: true }).waitFor()
  await a.getByRole('slider').first().press('Home')
  await a.getByRole('slider').last().press('Home')
  await a.getByText(/precision is undefined/).waitFor()
  await choose('contrast')
  await a.getByRole('button', { name: 'Fog' }).click()
  await a.getByText(/needs more contrast/).waitFor()
  await a.locator('input[type=color]').first().fill('#000000')
  await a.locator('input[type=color]').last().fill('#ffffff')
  await a.getByText('21.00 : 1').waitFor()
  await choose('daylight')
  await a.getByText('70° N', { exact: true }).click()
  await a.getByText('Midnight sun').waitFor()
  await a.getByText('24 h 0 m').waitFor()
  await a.getByText('Dec 21').click()
  await a.getByText('Polar night').waitFor()
  await a.getByText('Equator', { exact: true }).click()
  await a.getByText('12 h 0 m').waitFor()
  await choose('english')
  for (const [i, choice] of ['put out', 'ran into', 'fill in', 'look after', 'run out of'].entries()) {
    await a.getByRole('button').filter({ hasText: choice }).first().click()
    await a.getByRole('button', { name: i === 4 ? 'See results' : 'Next' }).click()
  }
  await a.getByText('80%', { exact: true }).waitFor()
  await a.getByText(/Retry missed/).click()
  await a.getByRole('button').filter({ hasText: 'put off' }).click()
  await a.getByRole('button', { name: 'See results' }).click()
  await a.getByText('100%', { exact: true }).waitFor()
  await page.locator('[data-step="1"]').click()
  await page.locator('[data-example=shapes]').waitFor()
  await page.setViewportSize({ width: 320, height: 760 })
  await checkLinks(2)
  for (const name of [
    'workshop',
    'skyline',
    'light',
    'shapes',
    'split',
    'sprint',
    'inbox',
    'contrast',
    'daylight',
    'english',
    'dough',
    'study',
  ]) {
    await choose(name)
    await b.locator('#ob-root > *').first().waitFor()
    await fits()
  }
  await page.locator('[data-action=replay]').click()
  await page.locator('[data-action=replay]').filter({ hasText: 'Finish' }).waitFor()
  await a.getByRole('slider').waitFor()
  await a.getByRole('slider').press('ArrowRight')
  await page.locator('[data-action=replay]').filter({ hasText: 'Replay' }).waitFor()
  await a.getByText(/185/).first().waitFor()
  await fits()
  assert.deepEqual(requests, [])
  assert.deepEqual(issues, [])
  console.log(
    '✓ Offline chat · all 12 examples, linked controls, calculations, replay, both languages, 320–1090px',
  )
  await page.close()
}
const browser = await chromium.launch({ channel: 'chromium', headless: true })
const site = await server()
try {
  console.log('Chromium', browser.version())
  await sdk(browser, site)
  await dshTest(browser)
  await responsiveGroups(browser, site)
  await gallery(browser)
  await integration(browser, site)
  await providerTest(browser, site)
} finally {
  site.stop()
  await browser.close()
}
await extensionTest()
