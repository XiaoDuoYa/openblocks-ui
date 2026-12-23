import { createServer } from 'node:http'
import { once } from 'node:events'
import { readFileSync, existsSync, statSync } from 'node:fs'
import { extname, resolve, sep } from 'node:path'
import assert from 'node:assert/strict'

export async function server() {
  const root = resolve('artifacts/fixture')
  const requests = []
  const s = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost')
    if (url.pathname === '/fixture/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end('{"data":[]}')
      return
    }
    if (url.pathname === '/fixture/anthropic/v1/messages' && req.method === 'POST') {
      let raw = ''
      for await (const chunk of req) raw += chunk.toString()
      const request = { body: JSON.parse(raw), closed: false, res }
      requests.push(request)
      res.on('close', () => {
        request.closed = true
      })
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      request.emit = (type, payload = {}) =>
        res.write('event: ' + type + '\ndata: ' + JSON.stringify({ type, ...payload }) + '\n\n')
      request.delta = (text) =>
        request.emit('content_block_delta', { index: 0, delta: { type: 'text_delta', text } })
      request.finish = () => {
        request.emit('content_block_stop', { index: 0 })
        request.emit('message_delta', { delta: { stop_reason: 'end_turn', title: 'Stream fixture' } })
        request.emit('message_stop')
        res.end()
      }
      request.emit('message_start', {
        message: { id: 'sample', type: 'message', role: 'assistant', content: [] },
      })
      request.emit('content_block_start', { index: 0, content_block: { type: 'text', text: '' } })
      request.delta('A simple estimate.\n\n')
      return
    }
    let file = resolve(root, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (url.pathname === '/sdk.js') file = resolve('dist/browser.js')
    else if (url.pathname === '/worker.js') file = resolve('dist/worker.js')
    else if (url.pathname === '/host') {
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'unsafe-inline'; worker-src 'self'; frame-src 'self'; connect-src 'none'",
      })
      res.end(
        '<!doctype html><meta charset="utf-8"><main id="host"></main><script src="/sdk.js"></script>',
      )
      return
    } else if (!file.startsWith(root + sep)) {
      res.writeHead(403)
      res.end()
      return
    }
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404)
      res.end()
      return
    }
    const type = {
      '.html': 'text/html; charset=utf-8',
      '.js': 'text/javascript',
      '.css': 'text/css',
      '.woff2': 'font/woff2',
      '.woff': 'font/woff',
      '.ttf': 'font/ttf',
    }
    if (extname(file) === '.html') {
      const csp = readFileSync(resolve(root, '_headers'), 'utf8').match(
        /Content-Security-Policy: (.*)/,
      )[1]
      res.setHeader('Content-Security-Policy', csp)
    }
    res.writeHead(200, { 'Content-Type': type[extname(file)] || 'application/octet-stream' })
    res.end(readFileSync(file))
  })
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  return {
    url: 'http://127.0.0.1:' + s.address().port,
    requests,
    stop: () => {
      s.closeAllConnections()
      s.close()
    },
  }
}
async function waitFor(check, msg) {
  const start = Date.now()
  while (!check()) {
    if (Date.now() - start > 5000) throw Error(msg)
    await new Promise((r) => setTimeout(r, 25))
  }
}

export async function integration(browser, site) {
  const p = await browser.newPage({ locale: 'en-US', viewport: { width: 1080, height: 900 } })
  p.setDefaultTimeout(6500)
  p.on('pageerror', (e) => console.error('Fixture:', e.message.slice(0, 180)))
  const requests = site.requests
  await p.route(/^https?:/, (route) =>
    route
      .request()
      .url()
      .startsWith(site.url + '/')
      ? route.continue()
      : route.abort(),
  )
  try {
    await p.goto(site.url + '/')
    await p.locator('[data-action=chat]').click()
    const edit = p.locator('textarea:visible').first()
    await edit.fill('Show quantities')
    await edit.press('Enter')
    const password = p.locator('input[type=password]')
    await password.fill('local-fixture-only')
    await password.press('Enter')
    await password.waitFor({ state: 'hidden' })
    await p.keyboard.press('Escape')
    await edit.waitFor()
    const send = async (text, n) => {
      await edit.fill(text)
      await edit.press('Enter')
      await waitFor(() => requests.length > n, 'No local SSE request ' + n)
      return requests[n]
    }
    const one = await send('Show quantities', 0)
    assert.equal(one.body.system.split('[OpenBlocks v1]').length, 2)
    assert.equal(one.body.stream, true)
    assert.doesNotMatch(JSON.stringify(one.body.messages), /OpenBlocks v1/)
    assert.doesNotMatch(await p.evaluate(() => JSON.stringify(localStorage)), /local-fixture-only/)
    await p.getByText('A simple estimate.', { exact: true }).first().waitFor()
    const head =
      '\x60\x60\x60openblocks\nconst [n,set]=useValue("n",2);return <Stack><Slider label="People" value={n} onChange={set}/>'
    one.delta(head)
    const first = p.frameLocator('.ob-answer iframe').first()
    await first.getByRole('button', { name: 'Increase', exact: true }).click()
    await first
      .locator('output')
      .getByText('3', { exact: true })
      .or(first.locator('output').filter({ hasText: '3' }))
      .first()
      .waitFor()
    assert.equal(one.closed, false)
    one.delta(
      '<Caption>Ready</Caption><SVG width={180} height={42}><text x={5} y={22}>{n}</text></SVG></Stack>\n\x60\x60\x60\n\nTwo for each guest.\n\n',
    )
    one.delta(
      '\x60\x60\x60openblocks\nconst [n]=useValue("n",2);return <Metric label="Total" value={n*2}/>\n\x60\x60\x60\n',
    )
    one.finish()
    await p.frameLocator('.ob-answer iframe').last().getByText('6', { exact: true }).waitFor()
    await first.getByText('Ready', { exact: true }).waitFor()
    await first.locator('svg text').filter({ hasText: '3' }).waitFor()
    await first.getByRole('slider').press('ArrowRight')
    await first.locator('svg text').filter({ hasText: '4' }).waitFor()
    await p.frameLocator('.ob-answer iframe').last().getByText('8', { exact: true }).waitFor()
    await p.getByRole('button', { name: 'Send', exact: true }).waitFor()
    const two = await send('Stop after a prefix', 1)
    two.delta(head)
    await p.frameLocator('.ob-answer iframe').nth(2).getByRole('slider').waitFor()
    await p.getByRole('button', { name: 'Stop', exact: true }).click()
    await waitFor(() => two.closed, 'The upstream stream was not cancelled')
    await p.getByRole('button', { name: 'Send', exact: true }).waitFor()
    const three = await send('Handle an interruption', 2)
    three.delta('The connection will end here.')
    three.res.end()
    await p.getByRole('button', { name: 'Send', exact: true }).waitFor()
    assert.equal(requests.length, 3)
    await p.getByRole('button', { name: 'OpenBlocks', exact: true }).click()
    await p.locator('.ob-answer iframe').first().waitFor({ state: 'detached' })
    const four = await send('Plain question', 3)
    assert.doesNotMatch(four.body.system, /OpenBlocks v1/)
    four.delta(
      'A plain Markdown **reply**.\n\nInline $x^2+1$.\n\n\x60\x60\x60mermaid\ngraph LR\nA[Start] --> B[End]\n\x60\x60\x60\n',
    )
    four.finish()
    await p.getByText('reply', { exact: true }).last().waitFor()
    await p.locator('.katex .katex-html').first().waitFor()
    await p.locator('svg[id^="standalone-mermaid-"]').first().waitFor()
    assert.equal(requests.length, 4)
    assert.equal(await p.locator('.ob-answer iframe').count(), 0)
    console.log(
      '✓ DeepSeek chat-demo · local HTTP SSE, prompt once, early interaction, linked tail, abort, broken stream, switch off, math, diagram',
    )
  } catch (error) {
    console.warn((await p.locator('body').innerText()).slice(-510))
    throw error
  } finally {
    await p.close()
  }
}
