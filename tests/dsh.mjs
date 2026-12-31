import assert from 'node:assert/strict'
import { once } from 'node:events'
import { copyFileSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { generateDSH } from './dsh/fixture.mjs'

export async function dshTest(browser) {
  const bundle = generateDSH()
  const { workerRoute } = await import(new URL('index.js', bundle))
  const html = new URL('index.html', bundle)
  copyFileSync('tests/dsh/index.html', html)
  await build({
    entryPoints: ['tests/dsh/entry.jsx'],
    outfile: fileURLToPath(new URL('harness.js', bundle)),
    bundle: true,
    jsx: 'automatic',
    loader: { '.md': 'text' },
    define: { 'process.env.NODE_ENV': '"production"' },
  })

  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname
    if (path === workerRoute.path) return workerRoute.handler(req, res)
    if (!['/', '/client.js', '/harness.js'].includes(path)) {
      res.writeHead(204)
      return res.end()
    }
    res.writeHead(200, {
      'content-type': path === '/' ? 'text/html; charset=utf-8' : 'text/javascript',
      'content-security-policy':
        "default-src 'none'; script-src 'self'; style-src 'unsafe-inline'; img-src data:; worker-src 'self'; frame-src 'self'",
    })
    res.end(readFileSync(path === '/' ? html : new URL(path.slice(1), bundle)))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}/`
  const page = await browser.newPage({ locale: 'zh-CN' })
  page.setDefaultTimeout(8000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    // Playwright also tries to run its helpers in the scriptless frame.
    if (msg.type() === 'error' && !msg.text().includes("Blocked script execution in 'about:srcdoc'"))
      errors.push(msg.text())
  })
  page.on('requestfailed', (r) => errors.push(r.failure()?.errorText))
  const action = (name) => page.locator(`[data-action="${name}"]`).click()
  const answer = page.locator('.dsh-ob-root')
  const id = () => answer.getAttribute('data-message-id')
  const frames = page.locator('iframe')
  const slider = page.frameLocator('iframe').first().getByRole('slider')
  const total = (n) =>
    page.frameLocator('iframe').nth(1).getByText(String(n), { exact: true }).waitFor()
  const toggle = page.getByRole('switch')
  try {
    const worker = await page.request.get(new URL(workerRoute.path, url).href)
    assert.equal(worker.status(), 200)
    assert.match(worker.headers()['content-security-policy'], /connect-src 'none'/)
    assert.equal((await page.request.post(worker.url())).status(), 405)
    await page.goto(url)
    await total(8)
    await action('draft')
    await slider.waitFor()
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(), '5')
    await action('interrupt')
    assert.equal(await frames.count(), 1)
    assert.equal(await slider.inputValue(), '5')
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(), '6')
    assert.equal(await page.locator('.dsh-ob-incomplete').count(), 0)
    await action('empty-draft')
    await action('interrupt')
    assert.equal(await frames.count(), 0)
    assert.match(await page.locator('.dsh-ob-incomplete').innerText(), /useValue/)
    await action('start')
    await slider.waitFor()
    assert.equal(await frames.count(), 1)
    assert.equal(await answer.getAttribute('data-streaming'), 'true')
    const attempt = await id()
    await slider.press('ArrowRight')
    await action('append')
    await total(10)
    await action('finish')
    assert.equal(await id(), attempt)
    assert.equal(await slider.inputValue(), '5')
    await action('stop')
    assert.equal(await id(), attempt)
    assert.match(await answer.innerText(), /Allow two slices/)
    assert.match(await page.locator('.dsh-ob-incomplete').innerText(), /已停止/)
    await slider.press('ArrowRight')
    assert.equal(await slider.inputValue(), '6')
    await action('retry')
    assert.notEqual(await id(), attempt)
    await action('append')
    await total(8)
    assert.equal(await slider.inputValue(), '4')
    await action('finish')
    await toggle.click()
    await answer.waitFor({ state: 'detached' })
    assert.equal(await frames.count(), 0)
    assert.equal(await page.locator('pre code.language-openblocks').count(), 2)
    assert.match(await page.getByTestId('assistant-reply').innerText(), /useValue/)
    await toggle.click()
    await total(8)
    await action('plain')
    assert.equal(await frames.count(), 0)
    assert.match(await answer.innerText(), /useState\(0\)/)

    await action('boundary')
    await total(8)
    const image = page.getByTestId('image-factory')
    assert.equal(await image.getAttribute('data-factory'), 'conversation.images.content')
    assert.equal(await image.getAttribute('data-images'), '1')
    assert.match(await answer.innerText(), /思考过程/)
    assert.deepEqual(
      await answer
        .locator('iframe, [data-testid="image-factory"]')
        .evaluateAll((nodes) => nodes.map((n) => n.tagName)),
      ['IFRAME', 'DIV', 'IFRAME'],
    )
    await slider.press('ArrowRight')
    await total(10)
    for (const name of ['a', 'b']) {
      await action('image-' + name)
      await page.locator(`img[src$="#${name}"]`).waitFor()
    }
    await action('split-stop')
    assert.equal(await frames.count(), 0)
    assert.equal((await answer.innerText()).match(/const pending/g)?.length, 1)
    assert.match(
      await page.locator('.dsh-ob-incomplete').innerText(),
      /const pending = 1\s+return <Grid>/,
    )
    await action('reset')
    await total(8)
    await action('theme')
    await page.waitForFunction(() => {
      const doc = document.querySelector('iframe')?.contentDocument
      return (
        doc?.defaultView.getComputedStyle(doc.documentElement).getPropertyValue('--ink').trim() ===
        '#f0f2f5'
      )
    })
    for (const width of [768, 320]) {
      await page.setViewportSize({ width, height: 800 })
      await slider.focus()
      assert.ok(await slider.evaluate((el) => el === document.activeElement))
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    }
    await page.goto(url + '?unavailable')
    assert.equal(await toggle.isDisabled(), true)
    assert.match(await toggle.innerText(), /不可用/)
    // A non-HTTP document selects the embedded Worker, as in Electron.
    await page.goto(html.href)
    await total(8)
    assert.ok(page.workers().some((w) => w.url().startsWith('blob:')))
    assert.deepEqual(errors, [])
    console.log(
      '✓ DSH · generated bundle, slots, streaming, images, recovery, themes and both Worker paths',
    )
  } finally {
    await page.close()
    server.close()
  }
}
