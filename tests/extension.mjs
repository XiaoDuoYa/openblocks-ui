import { chromium } from 'playwright'
import { getComposerPrompt } from 'openblocks-ui/prompt'
import { controls, chart } from './stream-sample.mjs'
import { buildSync } from 'esbuild'
import assert from 'node:assert/strict'
import { resolve, join } from 'node:path'
import { mkdtempSync, readFileSync, cpSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { pathToFileURL } from 'node:url'

const site = 'chat.deepseek.com'
const source =
  '// @openblocks\nconst [x,set]=useValue("amount",3)\nreturn <Stack><Slider label="Quantity" value={x} onChange={set}/><Button onClick={()=>set(n=>n+1)}>Plus</Button></Stack>'
const second = 'const [x]=useValue("amount",3);return <Metric label="Total" value={x*2}/>'
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')
const fixture = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>body{font:16px/1.6 system-ui;max-width:580px;margin:36px auto;color:#202027}textarea{width:500px;height:130px;margin-top:65px}pre{white-space:pre-wrap}</style></head><body>
<div data-role="user" class="ds-message--user"><div class="ds-markdown"><pre><code class="language-openblocks">return &lt;b&gt;Never run&lt;/b&gt;</code></pre></div></div>
<div class="ds-message"><div class="ds-markdown" id="answer">
Try it here.<div class="md-code-block"><pre><code>${escape(source)}</code></pre></div>
The total updates with the slider.<pre><code class="language-openblocks">${escape(second)}</code></pre>
<pre><code class="language-js">let example = 42</code></pre></div></div>
<form><textarea id="chat-input"></textarea><button type="submit" data-testid="send-button">Send</button></form><output></output>
<script>
const area=document.querySelector('textarea')
let state=''
function capture(e){e.preventDefault();document.querySelector('output').textContent=state}
area.addEventListener('input',()=>state=area.value)
area.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey)capture(e)})
document.querySelector('form').addEventListener('submit',capture)
</script></body></html>`

export async function extensionTest() {
  const temp = mkdtempSync(join(tmpdir(), 'openblocks-extension-'))
  // Grant fixture origins in this disposable profile only, instead of
  // automating Chrome's site permission dialog. The shipped bundle is unchanged.
  const dir = join(temp, 'test-extension')
  cpSync(resolve('extension/dist'), dir, { recursive: true })
  const manifest = JSON.parse(readFileSync(dir + '/manifest.json', 'utf8'))
  assert.deepEqual(manifest.permissions.sort(), ['activeTab', 'scripting', 'storage'])
  assert.equal(manifest.host_permissions, undefined)
  assert.equal(manifest.content_scripts, undefined)
  assert.equal(manifest.optional_host_permissions.length, 4)
  manifest.host_permissions = manifest.optional_host_permissions
  delete manifest.optional_host_permissions
  writeFileSync(dir + '/manifest.json', JSON.stringify(manifest))
  const browser = await chromium.launchPersistentContext(join(temp, 'profile'), {
    channel: 'chromium',
    headless: true,
    locale: 'en-US',
    args: [
      '--disable-background-networking',
      '--disable-extensions-except=' + dir,
      '--load-extension=' + dir,
    ],
  })
  browser.setDefaultTimeout(6000)
  const errors = []
  try {
    const worker = browser.serviceWorkers()[0] || (await browser.waitForEvent('serviceworker'))
    const id = new URL(worker.url()).host
    const page = await browser.newPage()
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') console.warn('Fixture:', m.text().slice(0, 200))
    })
    await browser.route(/^https?:/, (route) =>
      route.fulfill({ contentType: 'text/html; charset=utf-8', body: fixture }),
    )
    await page.goto('https://' + site + '/fixture')
    assert.equal(await page.locator('iframe').count(), 0)
    const configure = async (mode, enabled = true, host = site) =>
      worker.evaluate(
        async ({ host, enabled, mode }) => {
          const id = 'ob-' + host.replaceAll('.', '-')
          if (enabled && !(await chrome.scripting.getRegisteredContentScripts({ ids: [id] })).length)
            await chrome.scripting.registerContentScripts([
              { id, js: ['content.js'], matches: ['https://' + host + '/*'], runAt: 'document_idle' },
            ])
          await chrome.storage.local.set({ ['ob:' + host]: { mode, enabled } })
        },
        { host, enabled, mode },
      )
    // Exercise the packaged popup against an active fixture tab. Only the
    // browser-owned native permission sheet is replaced by the test grant.
    await page.bringToFront()
    const popupReady = browser.waitForEvent('page')
    await worker.evaluate(() =>
      chrome.tabs.create({ url: chrome.runtime.getURL('popup.html'), active: false }),
    )
    const popup = await popupReady
    await popup.locator('#site').filter({ hasText: 'DeepSeek' }).waitFor()
    await popup.locator('#enable').click()
    await popup.locator('#modes:enabled').waitFor()
    assert.equal(await popup.locator('#status').textContent(), '')
    if (process.env.OPENBLOCKS_CAPTURE)
      await popup.locator('body').screenshot({ path: 'artifacts/previews/extension.png' })
    await page.bringToFront()
    const textarea = page.locator('textarea'),
      button = page.locator('[data-openblocks-prompt] button')
    await button.waitFor()
    assert.equal(await page.locator('[data-openblocks-extension]').count(), 2)
    const first = page.frameLocator('[data-openblocks-extension] iframe').first()
    const last = page.frameLocator('[data-openblocks-extension] iframe').last()
    await first.getByText('Plus').click()
    await last.getByText('8', { exact: true }).waitFor()
    const raw = page.locator('#answer .md-code-block')
    assert.ok(await raw.isHidden())
    await page.getByText('Source', { exact: true }).first().click()
    assert.ok(await raw.isVisible())
    await page.getByText('Preview', { exact: true }).click()
    await raw.evaluate((e) => e.replaceWith(e.cloneNode(true)))
    await first.getByText('Plus').click()
    await last.getByText('10', { exact: true }).waitFor()
    // Replace the body as a chat renderer would, then highlight a completed
    // response with nested line spans. Use the same handler after the settle delay.
    const streamArea = page.locator('#answer')
    await streamArea.evaluate((e, code) => {
      const pre = document.createElement('pre'),
        body = document.createElement('code')
      body.textContent = code
      pre.append(body)
      e.replaceChildren(pre)
    }, controls)
    await first.getByRole('slider', { name: 'Cups' }).waitFor()
    await first.getByRole('slider').press('ArrowRight')
    await first.getByText('45', { exact: true }).waitFor()
    // Without a stream signal an idle, incomplete view still keeps its controls.
    await streamArea.getByText(/last working controls/).waitFor()
    await first.getByRole('slider').press('ArrowRight')
    await first.getByText('60', { exact: true }).waitFor()
    await streamArea.evaluate((el, code) => {
      window.streamFrame = el.querySelector('iframe')
      const replacement = document.createElement('pre')
      const content = document.createElement('code')
      for (const text of code.split('\n')) {
        const line = document.createElement('span')
        line.className = 'line'
        const token = document.createElement('span')
        token.textContent = text
        line.append(token)
        content.append(line)
      }
      replacement.append(content)
      el.querySelector('pre').replaceWith(replacement)
    }, controls + chart)
    await first.locator('svg rect').nth(3).waitFor()
    assert.ok(await streamArea.evaluate((el) => el.querySelector('iframe') === window.streamFrame))
    await page.waitForTimeout(790)
    await first.getByRole('switch').check()
    await first.getByText('68', { exact: true }).waitFor()
    await streamArea.getByText('Source', { exact: true }).click()
    assert.ok(await streamArea.locator('pre').isVisible())
    await streamArea.getByText('Preview', { exact: true }).click()
    await streamArea.evaluate((el, code) => {
      const root = document.createElement('div')
      root.className = 'ds-markdown'
      root.id = 'answer'
      const pre = document.createElement('pre'),
        body = document.createElement('code')
      for (const line of code.split('\n'))
        body.append(document.createTextNode(line), document.createElement('br'))
      pre.append(body)
      root.append(pre)
      el.replaceWith(root)
    }, controls + chart)
    await first.getByText('68', { exact: true }).waitFor()
    await first.getByRole('button', { name: '拿铁' }).click()
    await first.getByText('96', { exact: true }).waitFor()
    await streamArea
      .locator('pre code')
      .evaluate((el, s) => (el.textContent = s), controls + chart + '\ninvalid trailing code :')
    await streamArea.getByText(/last working controls/).waitFor()
    await first.getByRole('slider').press('ArrowRight')
    await first.getByText('120', { exact: true }).waitFor()
    await streamArea.locator('pre code').evaluate((el, s) => (el.textContent = s), controls + chart)
    await streamArea.getByText(/last working controls/).waitFor({ state: 'hidden' })
    await first.getByText('120', { exact: true }).waitFor()
    await textarea.fill('')
    await button.click()
    assert.equal(await textarea.inputValue(), '')
    await button.filter({ hasText: 'Type a question first' }).waitFor()
    await textarea.fill('How many?')
    await button.click()
    assert.equal(await textarea.inputValue(), 'How many?\n\n' + getComposerPrompt('en-US'))
    assert.match(await textarea.inputValue(), /lowercase <svg/)
    assert.doesNotMatch(await textarea.inputValue(), /Metric and SVG/)
    assert.equal(await page.locator('output').textContent(), '')
    await button.click()
    assert.equal(await textarea.inputValue(), 'How many?')
    // A longer suffix must never truncate a draft near the site's character limit.
    await textarea.evaluate((el) => {
      el.maxLength = el.value.length + 20
    })
    await button.click()
    assert.equal(await textarea.inputValue(), 'How many?')
    await textarea.evaluate((el) => el.removeAttribute('maxlength'))
    await textarea.press('Enter')
    assert.equal(await page.locator('output').textContent(), 'How many?')
    await popup.getByText('Append on send', { exact: true }).click()
    await page.bringToFront()
    await button.filter({ hasText: 'Auto' }).waitFor()
    await textarea.fill('Change the inputs')
    await textarea.press('Shift+Enter')
    assert.doesNotMatch(await textarea.inputValue(), /OpenBlocks/)
    await textarea.press('Enter')
    assert.equal((await page.locator('output').textContent()).split('[OpenBlocks v1]').length, 2)
    await page.getByRole('button', { name: 'Send' }).click()
    assert.equal((await page.locator('output').textContent()).split('[OpenBlocks v1]').length, 2)
    await textarea.fill('Estimate')
    await page.getByRole('button', { name: 'Send' }).click()
    assert.equal(
      await page.locator('output').textContent(),
      'Estimate\n\n' + getComposerPrompt('en-US'),
    )
    // React controls can capture a stale draft unless the native setter and
    // bubbling input event are dispatched before the site's key handler.
    const client = buildSync({
      stdin: {
        contents: `
      import React,{useState} from 'react'
      import {createRoot} from 'react-dom/client'
      function Editor(){
        const [text,set]=useState('')
        const [sent,record]=useState('')
        return <><textarea id="chat-input" value={text} onChange={e=>set(e.target.value)}
          onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();record(text)}}}/>
          <button data-testid="send-button" onClick={()=>record(text)}>Send</button>
          <output>{sent}</output></>
      }
      createRoot(document.querySelector('#root')).render(<Editor/>)
    `,
        loader: 'jsx',
        resolveDir: process.cwd(),
      },
      bundle: true,
      minify: true,
      write: false,
    }).outputFiles[0].text
    await page.route('https://' + site + '/react', (r) =>
      r.fulfill({
        contentType: 'text/html',
        body:
          '<!DOCTYPE html><main id="root" style="margin-top:90px"></main><script>' +
          client +
          '</script>',
      }),
    )
    await page.goto('https://' + site + '/react')
    await button.filter({ hasText: 'Auto' }).waitFor()
    await textarea.fill('React keyboard')
    await textarea.press('Enter')
    await page.locator('output').filter({ hasText: '[OpenBlocks v1]' }).waitFor()
    await textarea.fill('React pointer')
    await page.locator('[data-testid="send-button"]').click()
    assert.match(await page.locator('output').textContent(), /^React pointer\n\n\[OpenBlocks v1\]/)
    await page.goto('https://' + site + '/fixture')
    await first.getByText('Plus').waitFor()
    await popup.getByText('Render only', { exact: true }).click()
    await popup.close()
    await page.bringToFront()
    await button.waitFor({ state: 'detached' })
    await textarea.fill('Regular')
    await textarea.press('Enter')
    assert.equal(await page.locator('output').textContent(), 'Regular')
    await configure('manual', false)
    await page.locator('iframe').first().waitFor({ state: 'detached' })
    assert.equal(await page.locator('[data-openblocks-extension]').count(), 0)
    assert.ok(await raw.isVisible())
    assert.ok(await page.locator('[data-role=user] pre').isVisible())
    // A different host has a rich-text composer and user/assistant boundaries.
    await configure('manual', true, 'chatgpt.com')
    await page.route('https://chatgpt.com/**', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!DOCTYPE html><body>
    <div data-message-author-role="user"><pre><code>${escape(source)}</code></pre></div>
    <div data-message-author-role="assistant"><pre><code>${escape(source)}</code></pre></div>
    <div id="prompt-textarea" contenteditable="true" style="margin-top:120px"><p>My text</p></div></body>`,
      }),
    )
    await page.goto('https://chatgpt.com/fixture')
    await button.click()
    assert.match(await page.locator('#prompt-textarea').innerText(), /My text[^]*OpenBlocks v1/)
    await button.click()
    assert.equal(
      (await page.locator('#prompt-textarea').innerText()).split('[OpenBlocks v1]').length,
      2,
    )
    await first.getByText('Plus').waitFor()
    assert.equal(await page.locator('[data-openblocks-extension]').count(), 1)
    for (const [host, compose, tag] of [
      [
        'claude.ai',
        '<div class="ProseMirror" contenteditable="true">Question</div>',
        'div data-testid="assistant-message"',
      ],
      [
        'gemini.google.com',
        '<rich-textarea><div contenteditable="true">Question</div></rich-textarea>',
        'model-response',
      ],
    ]) {
      await configure('manual', true, host)
      await page.route('https://' + host + '/**', (r) =>
        r.fulfill({
          contentType: 'text/html',
          body: `<!DOCTYPE html><body><${tag}><pre><code>${escape(source)}</code></pre></${tag.split(' ')[0]}><div style="margin-top:100px">${compose}</div></body>`,
        }),
      )
      await page.goto('https://' + host + '/fixture')
      await button.click()
      assert.match(await page.locator('[contenteditable]').innerText(), /Question[^]*OpenBlocks v1/)
      await first.getByText('Plus').click()
      await first.getByText('4', { exact: true }).waitFor()
    }
    // Gemini wraps the actual pre in its own dark code card with a toolbar.
    // A hidden Quill clipboard, when present, must never receive the draft.
    await page.route('https://gemini.google.com/app', (route) =>
      route.fulfill({
        contentType: 'text/html; charset=utf-8',
        body: `
      <!doctype html><html><style>body{background:white;color:#202124;font:15px/1.6 system-ui;margin:0 auto;max-width:650px}
      code-block{display:block!important}.code-block{background:#141414;color:white;border-radius:20px;overflow:hidden;padding:16px}
      .ql-clipboard{position:absolute;left:-10000px;width:1px;height:1px}
      rich-textarea{display:block;margin-top:100px} .ql-editor{border:1px solid #aaa;border-radius:30px;padding:16px;min-height:32px}
      </style><body>
      <model-response><p>Before this chart</p>
        <code-block><div class="code-block"><div class="code-block-decoration">代码段 <button>Copy</button></div>
        <div class="formatted-code-block-internal-container"><pre><code>${escape(controls + chart)}</code></pre></div></div></code-block>
        <p>After this chart</p>
        <code-block id="normal"><pre><code>const normal = 42</code></pre></code-block>
      </model-response>
      <rich-textarea><div class="ql-clipboard" contenteditable="true"></div>
        <div role="textbox" class="ql-editor ql-blank" contenteditable="true"><p><br></p></div>
      </rich-textarea></body></html>`,
      }),
    )
    await page.goto('https://gemini.google.com/app')
    const draft = page.locator('rich-textarea .ql-editor')
    const nativeCard = page.locator('model-response code-block').first()
    await first.getByRole('slider').waitFor()
    assert.equal(await page.locator('code-block [data-openblocks-extension]').count(), 0)
    assert.ok(await nativeCard.isHidden())
    assert.ok(await page.locator('#normal').isVisible())
    assert.ok(await page.getByText('After this chart').isVisible())
    await first.getByRole('slider').press('ArrowRight')
    await first.getByText('45', { exact: true }).waitFor()
    await page.getByText('Source', { exact: true }).click()
    assert.ok(await nativeCard.isVisible())
    assert.ok(await page.getByText('Copy', { exact: true }).isVisible())
    await page.getByText('Preview', { exact: true }).click()
    await first.getByText('45', { exact: true }).waitFor()
    // A long model prelude can pause before returning even a single element.
    const geminiCode = nativeCard.locator('pre code')
    const prelude = '// @openblocks\nfunction Explore(){const [x,set]=useState(2)\n'
    const controlsOnly =
      prelude + 'return (<Stack>{/* settings */}<Slider label="Radius" value={x} onChange={set}/>'
    await page.evaluate(() => {
      const stop = document.createElement('button')
      stop.dataset.testId = 'stop-button'
      stop.textContent = 'Stop'
      document.body.append(stop)
    })
    await geminiCode.evaluate((el, s) => (el.textContent = s), prelude)
    await page.waitForTimeout(2800)
    const failed = page.getByText(/could not run|last working controls/)
    assert.equal(await failed.count(), 0)
    await geminiCode.evaluate((el, s) => (el.textContent = s), controlsOnly)
    const radius = first.getByRole('slider', { name: 'Radius' })
    await radius.press('ArrowRight')
    await first.getByText('3', { exact: true }).waitFor()
    await page.locator('model-response').evaluate((el) => el.setAttribute('aria-busy', 'true'))
    await page.locator('[data-test-id="stop-button"]').evaluate((el) => el.remove())
    await geminiCode.evaluate(
      (el, s) => (el.textContent = s),
      controlsOnly + '{/* figure */}<svg><circle r={x}/></svg></Stack>)}',
    )
    await first.locator('circle[r="3"]').waitFor()
    await page.locator('model-response').evaluate((el) => el.removeAttribute('aria-busy'))
    await page.waitForTimeout(350)
    await radius.press('ArrowRight')
    await first.locator('circle[r="4"]').waitFor()
    assert.equal(await failed.count(), 0)
    await geminiCode.evaluate((el) => {
      el.closest('model-response').setAttribute('aria-busy', 'true')
      el.textContent = '// @openblocks\nreturn <Missing/>'
    })
    await page.waitForTimeout(200)
    await page.locator('model-response').evaluate((el) => el.removeAttribute('aria-busy'))
    await page.getByText(/could not run/).waitFor()
    await button.click()
    assert.doesNotMatch(await draft.innerText(), /OpenBlocks/)
    await button.filter({ hasText: 'Type a question first' }).waitFor()
    await draft.fill('Budget for our team')
    await button.click()
    await button.filter({ hasText: '✓' }).waitFor()
    assert.match(await draft.innerText(), /^Budget for our team[^]*OpenBlocks v1/)
    assert.match(await draft.innerText(), /Grid min=\{\d+\}/)
    assert.doesNotMatch(await draft.innerText(), /Count|Double|<Slider|<Stack>/)
    assert.equal(await page.locator('.ql-clipboard').innerText(), '')
    await draft.evaluate((el) => el.replaceChildren(document.createElement('br')))
    await button.filter({ hasText: '+ OpenBlocks' }).waitFor()
    await configure('manual', false, 'gemini.google.com')
    await button.waitFor({ state: 'detached' })
    assert.ok(await nativeCard.isVisible())
    assert.equal(await nativeCard.evaluate((el) => el.style.display), '')
    await page.goto('https://example.invalid/fixture')
    assert.equal(await page.locator('iframe').count(), 0)
    assert.equal(await page.locator('[data-openblocks-prompt]').count(), 0)
    await page.goto('chrome-extension://' + id + '/popup.html')
    await page.locator('#unsupported').waitFor()
    assert.ok(await page.locator('#enable').isDisabled())
    assert.deepEqual(errors, [])
    console.log(
      '✓ MV3 local fixtures · opt-in, two shared regions, rerender, composer modes, disable, rich-text, unsupported host',
    )
  } catch (error) {
    for (const p of browser.pages())
      console.error(
        p.url(),
        p.frames().map((f) => f.url().slice(0, 100)),
        (
          await p
            .locator('body')
            .innerText()
            .catch(() => '')
        ).slice(0, 220),
      )
    throw error
  } finally {
    await browser.close()
    rmSync(temp, { force: true, recursive: true })
  }
}
if (import.meta.url === pathToFileURL(process.argv[1]).href) await extensionTest()
