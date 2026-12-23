import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const source = readFileSync('examples/counter.md', 'utf8')
const messages = (text) => [
  { type: 'message_start', message: { id: 'local', model: 'sample' } },
  { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } },
  { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text } },
  { type: 'content_block_stop', index: 0 },
  { type: 'message_delta', delta: { stop_reason: 'end_turn' } },
  { type: 'message_stop' },
]
const chunks = (text) => [
  { choices: [{ delta: { role: 'assistant' } }] },
  { choices: [{ delta: { reasoning_content: 'Private reasoning' } }] },
  { choices: [{ delta: { content: text.slice(0, 42) } }] },
  { choices: [{ delta: { content: text.slice(42) }, finish_reason: 'stop' }] },
]
export async function providerTest(browser, local) {
  const p = await browser.newPage({ viewport: { width: 1070, height: 920 }, locale: 'zh-CN' })
  p.setDefaultTimeout(6500)
  const sent = [],
    issues = []
  p.on('pageerror', (e) => issues.push(e.message))
  p.on('console', (m) => {
    if (m.type() === 'error' && m.text().includes('Content Security Policy'))
      issues.push(m.text().slice(0, 108))
  })
  await p.route(/^https?:/, async (route) => {
    const req = route.request(),
      url = req.url()
    if (url.startsWith(local.url + '/')) return route.continue()
    const headers = {
      'access-control-allow-origin': local.url,
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers':
        'content-type, authorization, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access',
    }
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers })
    const body = req.method() === 'POST' ? req.postDataJSON() : null
    sent.push({ url, key: req.headers()['x-api-key'], auth: req.headers().authorization, body })
    if (url.endsWith('/models'))
      return route.fulfill({ headers, json: { data: [{ id: 'model-from-list' }] } })
    if (url.includes('/failure/'))
      return route.fulfill({
        headers,
        status: 401,
        json: { error: { message: 'Never store this reply or echo the credential' } },
      })
    if (url.includes('/plain/'))
      return route.fulfill({
        headers,
        json: { choices: [{ message: { content: source }, finish_reason: 'stop' }] },
      })
    if (url.includes('/cut/'))
      return route.fulfill({
        headers,
        contentType: 'text/event-stream',
        body:
          'data: ' +
          JSON.stringify({ choices: [{ delta: { content: 'Interrupted text' } }] }) +
          '\n\n',
      })
    const items = url.endsWith('/messages') ? messages(source) : chunks(source)
    return route.fulfill({
      headers,
      contentType: 'text/event-stream',
      body: items.map((x) => 'data: ' + JSON.stringify(x) + '\r\n\r\n').join(''),
    })
  })
  const form = p.locator('[data-connection]'),
    model = form.locator('[name=model]'),
    base = form.locator('[name=base]'),
    secret = form.locator('input[type=password]')
  const composer = p.locator('textarea:visible').first()
  const open = async (provider) => {
    await p.locator('[data-model-picker]').click()
    await form.locator('[name=provider][value=' + provider + ']').check()
  }
  const save = async (token) => {
    await secret.fill(token)
    await form.locator('button[type=submit]').click()
    await form.waitFor({ state: 'hidden' })
  }
  const send = async (text = 'How many slices?') => {
    const count = sent.length
    await composer.fill(text)
    await composer.press('Enter')
    await p.getByRole('button', { name: 'Send', exact: true }).waitFor()
    assert.equal(sent.length, count + 1)
    return sent.at(-1)
  }
  try {
    await p.goto(local.url + '/?lang=zh#study')
    await p.frameLocator('iframe').first().getByText('智能复习调度器').waitFor()
    await p.getByRole('button', { name: 'Language' }).click()
    await p.locator('[data-action=chat]').click()
    for (const [provider, url] of [
      ['openai', 'https://api.openai.com/v1/chat/completions'],
      ['gemini', 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'],
      ['anthropic', 'https://api.anthropic.com/v1/messages'],
      ['openrouter', 'https://openrouter.ai/api/v1/chat/completions'],
      ['custom', 'https://gateway.example/tenant/v1/chat/completions'],
    ]) {
      await open(provider)
      assert.equal(await secret.inputValue(), '')
      if (provider === 'custom') {
        await base.fill('http://untrusted.invalid/v1')
        await secret.fill('test-only')
        await model.fill('local-test')
        await form.locator('button[type=submit]').click()
        await form.getByRole('alert').waitFor()
        await base.fill(url)
        assert.equal(await secret.inputValue(), '')
      }
      const token = 'fixture-' + provider
      if (provider === 'openai') {
        await secret.fill(token)
        await form.getByText('List models', { exact: true }).click()
        await form.getByRole('status').waitFor()
        assert.equal(await model.inputValue(), 'model-from-list')
        assert.equal(sent.at(-1).url, 'https://api.openai.com/v1/models')
      } else await model.fill('selected-model')
      await save(token)
      const call = await send()
      assert.equal(call.url, url)
      assert.equal(call.body.model, provider === 'openai' ? 'model-from-list' : 'selected-model')
      assert.equal(call.body.stream, true)
      assert.equal(call.body.messages.filter((m) => m.role === 'user').length, 1)
      assert.doesNotMatch(
        JSON.stringify(call.body),
        /deepseek_web_search|latest_reminder|Private reasoning|该助手为DeepSeek|fixture-/
      )
      assert.equal(JSON.stringify(call.body).split('[OpenBlocks v1]').length, 2)
      assert.equal(call.auth, provider === 'anthropic' ? undefined : 'Bearer ' + token)
      assert.equal(call.key, provider === 'anthropic' ? token : undefined)
      assert.equal(await p.locator('input[type=file]').count(), 0)
      const first = p.frameLocator('.ob-answer iframe').first()
      await first.getByRole('slider').press('ArrowRight')
      await p.frameLocator('.ob-answer iframe').nth(1).getByText('10', { exact: true }).waitFor()
      assert.equal(await p.getByText('Private reasoning', { exact: true }).count(), 0)
      if (provider === 'openai') {
        const next = await send('Try another value')
        assert.deepEqual(
          next.body.messages.map((m) => m.role),
          ['system', 'user', 'assistant', 'user']
        )
      }
    }
    // An invalid custom endpoint must never inherit an API key.
    await open('custom')
    await base.fill('https://gateway.example/plain')
    await model.fill('model')
    await form.locator('button[type=submit]').click()
    await form.getByRole('alert').waitFor()
    await save('only-different')
    const plain = await send()
    assert.equal(plain.auth, 'Bearer only-different')
    assert.equal(plain.body.messages.filter((m) => m.role === 'user').length, 1)
    await p.frameLocator('.ob-answer iframe').first().getByRole('slider').waitFor()
    await open('custom')
    await form.locator('[name=protocol]').selectOption('messages')
    await base.fill('https://gateway.example/tenant/v1/messages')
    await model.fill('model')
    await save('custom-message-test')
    const customMessage = await send()
    assert.equal(customMessage.url, 'https://gateway.example/tenant/v1/messages')
    assert.equal(customMessage.key, 'custom-message-test')
    assert.equal(customMessage.auth, undefined)
    await p.frameLocator('.ob-answer iframe').first().getByRole('slider').waitFor()
    await open('custom')
    await form.locator('[name=protocol]').selectOption('chat')
    await base.fill('https://fail.example/failure/v1')
    await model.fill('model')
    await save('invalid-test-only')
    await send()
    await p
      .getByText(/API Key is invalid/)
      .first()
      .waitFor()
    assert.doesNotMatch(await p.locator('body').innerText(), /Never store this reply/)
    await open('custom')
    await base.fill('https://cut.example/cut/v1')
    await model.fill('model')
    await save('no-real-secret')
    await send()
    await p.getByText(/reply was interrupted/).waitFor()
    await open('custom')
    await form.getByText('Clear key').click()
    assert.equal(await p.locator('[data-model-picker]').getAttribute('data-connected'), 'false')
    assert.doesNotMatch(
      await p.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
      /fixture-|only-different|no-real-secret/
    )
    await p.reload()
    await p.locator('[data-action=chat]').click()
    await p.locator('[data-model-picker][data-connected=false]').waitFor()
    // Remembering is an explicit, per-destination decision. Exercise a real
    // reload, including Web Crypto key persistence in this temporary profile.
    const remember = form.locator('[name=remember]')
    const connectAgain = async () => {
      await form.locator('button[type=submit]').click()
      await form.waitFor({ state: 'hidden' })
    }
    const reload = async () => {
      const before = sent.length
      await p.reload()
      await p.locator('[data-action=chat]').click()
      assert.equal(sent.length, before, 'Restoring credentials must not send requests')
    }
    await open('openai')
    assert.equal(await remember.isChecked(), false)
    await model.fill('kept-model')
    await secret.fill('private-fixture-a')
    await remember.check()
    await connectAgain()
    const storage = await p.evaluate(() => JSON.stringify([localStorage, sessionStorage]))
    assert.match(storage, /openblocks:connections/)
    assert.doesNotMatch(storage, /private-fixture-a|kept-model/)
    await reload()
    await p.locator('[data-model-picker]').filter({ hasText: 'kept-model' }).waitFor()
    assert.equal((await send('Use my saved choice')).auth, 'Bearer private-fixture-a')
    await open('custom')
    assert.equal(await remember.isChecked(), false)
    await base.fill('https://second.example/tenantA/v1')
    await model.fill('another')
    await secret.fill('private-fixture-b')
    await remember.check()
    await connectAgain()
    await reload()
    assert.equal((await send('Second endpoint')).auth, 'Bearer private-fixture-b')
    await open('custom')
    await base.fill('https://second.example/tenantB/v1')
    assert.equal(await remember.isChecked(), false)
    await form.locator('button[type=submit]').click()
    await form.getByRole('alert').waitFor()
    await form.locator('[name=provider][value=openai]').check()
    assert.equal(await remember.isChecked(), true)
    assert.equal(await secret.inputValue(), '')
    await remember.uncheck()
    await connectAgain()
    assert.equal((await send('In memory')).auth, 'Bearer private-fixture-a')
    await reload()
    await p.locator('[data-model-picker][data-connected=false]').waitFor()
    await open('custom')
    assert.equal(await remember.isChecked(), true)
    await connectAgain()
    await open('custom')
    await form.getByText('Clear key', { exact: true }).click()
    await form.waitFor({ state: 'hidden' })
    assert.equal(await p.evaluate(() => localStorage.getItem('openblocks:connections:v1')), null)
    await reload()
    await p.locator('[data-model-picker][data-connected=false]').waitFor()
    assert.deepEqual(issues, [])
    console.log(
      '✓ Provider fixtures · OpenAI, Gemini, Claude, OpenRouter, custom, model list, linked state, key and history boundaries, errors, opt-in restoration and clearing'
    )
  } catch (error) {
    console.error(
      'Provider test:',
      (await p.locator('body').innerText()).slice(-470),
      sent.map((x) => x.url)
    )
    throw error
  } finally {
    await p.close()
  }
}
