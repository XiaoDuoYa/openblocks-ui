import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { parseMessage, readable, limits, validateTree, createSession } from 'openblocks-ui/core'
import { markdown, openBlocksPlugin } from 'openblocks-ui/markdown'
import { getComposerPrompt, getSystemPrompt, withOpenBlocks, catalog } from 'openblocks-ui/prompt'
import MarkdownIt from 'markdown-it'
import { createVM } from '../dist/vm.js'
import { controls, chart } from './stream-sample.mjs'

const fence = (code) => '\x60\x60\x60openblocks\n' + code + '\n\x60\x60\x60'
const blocks = (txt, pending = false) => parseMessage(txt, pending).filter((p) => p.kind === 'block')
const render = (vm, ...sources) =>
  vm.update({
    type: 'render',
    blocks: sources.map((item, i) => ({
      id: 'b' + i,
      ...(typeof item === 'string' ? { code: item } : item),
    })),
  })
const visit = (node) =>
  Array.isArray(node)
    ? node.flatMap(visit)
    : !node
      ? []
      : typeof node === 'string'
        ? [node]
        : [node, ...visit(node.children)]
const texts = (node) =>
  visit(node)
    .filter((x) => typeof x === 'string')
    .join('')
const input = (vm, handler, value) =>
  vm.update({
    type: 'input',
    event: { handler, payload: { target: { value: String(value), checked: !!value } } },
  })
const guest = async (t, options) => {
  const vm = await createVM(options)
  t.after(vm.dispose)
  return vm
}

test('Markdown and the two explicit fence markers preserve boundaries and code samples', () => {
  const msg =
    'Hi\n\n' + fence('<b>OK</b>') + '\nMore\n~~~openblocks\r\nreturn <Text>a</Text>\r\n~~~\r\nEnd'
  const parts = parseMessage(msg)
  assert.deepEqual(
    parts.map((p) => (p.kind === 'block' ? p.id : p.text.trim())),
    ['Hi', 'b0', 'More', 'b1', 'End'],
  )
  assert.equal(readable(msg), 'Hi\n\nMore\n\nEnd')
  assert.equal(parts[3].code, 'return <Text>a</Text>')
  for (const example of [
    '\x60\x60\x60\x60md\n' + msg + '\n\x60\x60\x60\x60',
    '> ' + fence('1').replaceAll('\n', '\n> '),
    '    ' + fence('1'),
    '\x60\x60\x60jsx\nreturn <Text/>\n\x60\x60\x60',
    fence('1').replace('openblocks', 'openblocks extra'),
  ]) {
    assert.equal(blocks(example).length, 0)
  }
})
test('partial delimiters are hidden during streaming, truncation is explicit at EOF', () => {
  const text = 'Before\n\n' + fence('<Text>Hello</Text>')
  for (let i = 9; i < 22; i++) assert.equal(readable(text.slice(0, i)).startsWith('Before'), true)
  assert.deepEqual(parseMessage('Hi\n\x60\x60\x60openblo', true), [{ kind: 'markdown', text: 'Hi\n' }])
  const unfinished = text.slice(0, -3)
  assert.equal(blocks(unfinished, true)[0].pending, true)
  assert.equal(blocks(unfinished, false)[0].error, 'incomplete')
  assert.equal(blocks(fence('1'.repeat(limits.characters + 1)))[0].error, 'limit')
  assert.equal(blocks((fence('1') + '\n').repeat(9))[8].error, 'limit')
})
test('ordinary Markdown is escaped, images cannot call out, links use safe protocols', () => {
  const html = markdown(
    '<script>1</script> [x](javascript:alert) ![p](https://example.com/a) [y](https://example.org)',
  )
  assert.doesNotMatch(html, /<script|<img|href="javascript:/i)
  assert.match(html, /noopener noreferrer/)
  const md = new MarkdownIt().use(openBlocksPlugin)
  const source = fence('return <b>secret</b>')
  assert.doesNotMatch(md.render(source), /data-ob-slot/)
  assert.equal(md.render(source, { openblocks: true }).trim(), '<div data-ob-slot="b0"></div>')
  assert.doesNotMatch(
    md.render('> ' + source.replaceAll('\n', '\n> '), { openblocks: true }),
    /data-ob-slot/,
  )
})
test('prompt profiles are idempotent and never supply a runnable dummy reply', () => {
  for (const mode of ['minimal', 'standard', 'extended']) {
    const p = withOpenBlocks('Original', mode)
    assert.equal(withOpenBlocks(p), p)
    assert.equal(readFileSync('prompts/' + mode + '.md', 'utf8').trim(), getSystemPrompt(mode))
    assert.equal(blocks(p).length, 0)
    assert.doesNotMatch(p, /label="(Count|Double)"/)
  }
  for (const lang of ['en', 'zh-CN']) {
    const prompt = getComposerPrompt(lang)
    assert.equal(blocks(prompt).length, 0)
    assert.match(prompt, /\/\/ @openblocks/)
    assert.match(prompt, /<svg viewBox=/)
    assert.equal(withOpenBlocks(prompt), prompt)
    assert.doesNotMatch(prompt, /setN|Double|<Slider|<Stack>/)
  }
  assert.deepEqual(JSON.parse(readFileSync('docs/components.json', 'utf8')), catalog)
})
test('the SDK and both composer languages describe adaptive groups without a sample program', () => {
  const full = [
    getComposerPrompt('en-US'),
    getComposerPrompt('zh-CN'),
    getSystemPrompt(),
    getSystemPrompt('extended'),
  ]
  for (const prompt of [getSystemPrompt('minimal'), ...full]) {
    assert.match(prompt, /Stack/)
    assert.match(prompt, /Row/)
    assert.match(prompt, /Grid min=\{\d+\}/)
    assert.doesNotMatch(prompt, /\breturn\s*\(?\s*<|<\/(Row|Grid|Stack)>/)
  }
  for (const prompt of full) {
    assert.match(prompt, /Grid cols=\{2\}/)
    assert.match(prompt, /Row justify="between"/)
    assert.match(prompt, /Metric large/)
  }
})
test('completed controls render before unfinished handlers and retain state on completion', async (t) => {
  const vm = await guest(t)
  const head =
    'const [n,set]=useState(1);return (<Stack><Button onClick={()=>set(x=>x+1)}>Click {n}</Button>'
  const part = render(vm, { code: head + '<Button onClick={()=>{set(', pending: true })
  assert.equal(texts(part.views[0]?.tree), 'Click 1')
  const click = visit(part.views[0].tree).find((e) => e.tag === 'button').events.onClick
  assert.equal(texts(input(vm, click).views[0].tree), 'Click 2')
  const tail = render(vm, head + '<Text>End {n}</Text></Stack>)')
  assert.equal(texts(tail.views[0].tree), 'Click 2End 2')
  assert.equal(render(vm, head + '<Text>End {n}</Text></Stack>)').views.length, 0)
})
test('a single named component streams past JSX comments and keeps hooks at EOF', async (t) => {
  const vm = await guest(t)
  const head = `// @openblocks
    function Lab() {
      const [n, set] = useState(1)
      return (<Stack>
        {/* first section */}
        <Button onClick={()=>set(v=>v+1)}>Step {n}</Button>`
  const tail = `{/* graph */}<svg viewBox="0 0 100 60">{/* marks */}<circle r={n}/></svg>`
  const draft = (code) => render(vm, { code, pending: true }).views[0]
  assert.equal(draft(head.slice(0, head.indexOf('return'))), undefined)
  const first = draft(head)
  assert.equal(texts(first.tree), 'Step 1')
  const click = visit(first.tree).find((n) => n.tag === 'button').events.onClick
  assert.equal(texts(input(vm, click).views[0].tree), 'Step 2')
  const graph = draft(head + tail + '<Button onClick={()=>')
  assert.equal(visit(graph.tree).find((n) => n.tag === 'circle').attrs.r, 2)
  const complete = head + tail + '</Stack>)\n}; // end'
  const final = render(vm, complete).views[0]
  assert.equal(texts(final.tree), 'Step 2')
  assert.equal(texts(input(vm, click).views[0].tree), 'Step 3')
  const explicit = render(vm, complete + '\nreturn <Lab />').views[0]
  assert.equal(texts(explicit.tree), 'Step 3')
  assert.equal(texts(input(vm, click).views[0].tree), 'Step 4')
})
test('JSX comment handling does not repair invalid input or call arbitrary helpers', async (t) => {
  const vm = await guest(t)
  const commented = 'return <Stack>{/* note */}<b>First</b>{ /* A */ /* B */ }<b>Next</b>'
  const first = render(vm, { code: commented, pending: true }).views[0]
  assert.equal(texts(first.tree), 'FirstNext')
  for (const body of [
    'function helper(){return <b>lowercase</b>}',
    'function NeedsProps(p){return <b>props</b>}',
    'function One(){return <b>one</b>} function Two(){return <b>two</b>}',
    'function Unused(){return <b>unused</b>} const other=1',
    'function Broken(){return <div>{1 + /* gap */}</div>}',
    'function Cut(){return <b>early</b>',
    'function Cut(){return <div>{/* unclosed',
    'function Unsafe(){return <iframe/>}',
  ]) {
    const rejected = render(vm, body).views[0]
    assert.ok(rejected.error, body)
    assert.equal(rejected.tree, undefined)
  }
  assert.equal(
    texts(render(vm, 'function Child(){return <b>ignored</b>} return <b>root</b>').views[0].tree),
    'root',
  )
})
test('shared state updates only subscribed regions and stays inside one message', async (t) => {
  const vm = await guest(t),
    other = await guest(t)
  const source = readFileSync('examples/counter.md', 'utf8')
  const show = (vm) =>
    vm.update({
      type: 'render',
      blocks: [...blocks(source), { id: 'b2', code: '<span>Stable</span>' }],
    })
  const result = show(vm)
  const slider = visit(result.views[0].tree).find((el) => el.tag === 'input')
  const next = input(vm, slider.events.onChange, 7)
  assert.equal(next.choices.people, 7)
  assert.deepEqual(
    next.views.map((x) => x.id),
    ['b0', 'b1'],
  )
  assert.equal(texts(next.views[1].tree), 'Slices14Drinks7')
  assert.equal(show(other).choices.people, 4)
})
test('custom JSX, typed local values, fragments, optional chaining and nullish coalescing', async (t) => {
  const vm = await guest(t, {
    components: { Greeting: 'return <b>{props.person?.name ?? "none"}</b>' },
  })
  const { views } = render(
    vm,
    'const a: {name:string}={name:"Sol"};return <><Greeting person={a}/><i>{a?.age ?? "?"}</i></>',
  )
  assert.equal(texts(views[0].tree), 'Sol?')
  await assert.rejects(createVM({ components: { Button: 'return null' } }), /taken/)
})
test('no host APIs, string values stay inside the VM, guest errors do not swallow siblings', async (t) => {
  const vm = await guest(t)
  const out = render(
    vm,
    'const [x]=useValue("x","private");return <b>{[typeof fetch,typeof process,typeof window,typeof document,typeof require].join(",")}</b>',
    'return <Missing/>',
    '<b>Still here</b>',
  )
  assert.equal(texts(out.views[0].tree), Array(5).fill('undefined').join(','))
  assert.deepEqual(out.choices, {})
  assert.ok(out.views[1].error)
  assert.equal(texts(out.views[2].tree), 'Still here')
  const retry = render(vm, '<b>done</b>', '<b>recovered</b>')
  assert.equal(texts(retry.views[1].tree), 'recovered')
})
test('host validates untrusted elements, input types, properties, styles and URLs', async (t) => {
  const vm = await guest(t)
  const out = render(
    vm,
    '<script>bad</script>',
    '<input type="file" onError={()=>{}} autoFocus style={{position:"fixed",color:"red",background:"url(https://example.org)"}}/>',
    '<img src="https://example.org/track"/>',
    '<svg><rect fill="url(#ok)" stroke="url(https://example.org)"/></svg>',
  )
  assert.throws(() => validateTree(out.views[0].tree))
  const field = validateTree(out.views[1].tree)
  assert.equal(field.attrs.type, 'text')
  assert.deepEqual(field.attrs.style, { color: 'red' })
  assert.deepEqual(field.events, {})
  assert.equal(field.attrs.autoFocus, undefined)
  assert.equal(validateTree(out.views[2].tree).attrs.src, undefined)
  assert.deepEqual(validateTree(out.views[3].tree).children[0].attrs, { fill: 'url(#ok)' })
})
test('runaway code is bounded by the guest deadline', async (t) => {
  const vm = await guest(t)
  const start = Date.now()
  let error
  try {
    error = render(vm, 'while(true){}').views[0]?.error
  } catch (e) {
    error = e.message
  }
  assert.match(String(error), /interrupt|timeout/i)
  assert.ok(Date.now() - start < 4000)
})
test('session consolidates streaming snapshots but preserves click order and ignores late replies', () => {
  let receive,
    failed,
    closed = 0
  const sent = [],
    results = []
  const session = createSession({
    onUpdate: (x) => results.push(x),
    transport: () => ({
      send: (request) => sent.push(request),
      listen: (next, fail) => {
        receive = next
        failed = fail
      },
      close: () => closed++,
    }),
  })
  const send = (code) => session.render([{ id: 'b0', code }])
  session.render([])
  assert.equal(sent.length, 0)
  send('a')
  send('ab')
  send('abc')
  session.dispatch({ handler: 'x', payload: {} })
  session.dispatch({ handler: 'x', payload: {} })
  for (let i = 0; i < 6; i++) session.dispatch({ handler: 'r', continuous: true, payload: { i } })
  assert.equal(sent.length, 1)
  for (let seq = 1; seq <= 4; seq++) receive({ seq, result: { views: [] } })
  assert.deepEqual(
    sent.map((s) => (s.command.type === 'input' ? s.command.event.handler : s.command.blocks[0].code)),
    ['a', 'abc', 'x', 'x', 'r'],
  )
  assert.equal(sent[4].command.event.payload.i, 5)
  session.dispose()
  receive({ seq: 5, result: { views: [] } })
  failed()
  assert.equal(closed, 1)
  assert.equal(results.length, 4)
})
test('all example responses execute and validate in both locales', async (t) => {
  for (const name of readdirSync('examples').filter((f) => f.endsWith('.md')))
    for (const locale of ['en', 'zh-CN']) {
      const vm = await createVM({ locale })
      try {
        const source = readFileSync('examples/' + name, 'utf8')
        const result = vm.update({ type: 'render', blocks: blocks(source) })
        assert.ok(result.views.length > 0, name)
        for (const view of result.views) {
          assert.equal(view.error, undefined, name + ' ' + view.error)
          validateTree(view.tree)
        }
      } finally {
        vm.dispose()
      }
    }
})

test('early slider stays live across chart arrival, fence closure and repeated final frames', async (t) => {
  const vm = await guest(t)
  const draft = render(vm, { code: controls, pending: true }).views[0]
  const slider = visit(draft.tree).find((n) => n.attrs?.type === 'range').events.onChange
  assert.equal(input(vm, slider, 3).choices.cups, 3)
  for (let n = 0; n <= chart.length; n += 13) {
    const next = render(vm, { code: controls + chart.slice(0, n), pending: true })
    assert.equal(
      next.views.some((v) => v.error && !v.pending),
      false,
    )
  }
  render(vm, { code: controls + chart, pending: true })
  const before = input(vm, slider, 4)
  assert.equal(before.choices.cups, 4)
  assert.equal(visit(before.views[0].tree).filter((e) => e.tag === 'rect').length, 4)
  render(vm, controls + chart)
  assert.deepEqual(render(vm, controls + chart).views, [])
  const done = input(vm, slider, 5)
  assert.equal(done.choices.cups, 5)
  assert.match(texts(done.views[0].tree), /Total75/)
})
test('SVG and Svg use native safe nodes, preserving registered overrides and literal text', async (t) => {
  const vm = await guest(t)
  for (const name of ['SVG', 'Svg']) {
    const result = render(
      vm,
      'return <' + name + ' width={320} height={130}><text>SVG &amp; Svg</text></' + name + '>',
    )
    const node = validateTree(result.views[0].tree)
    assert.equal(node.tag, 'svg')
    assert.equal(node.attrs.viewBox, '0 0 320 130')
    assert.equal(node.attrs.fill, 'currentColor')
    assert.equal(texts(node), 'SVG & Svg')
  }
  const original = render(vm, 'return <svg viewBox="1 2 3 4"><text>uppercase SVG</text></svg>')
  assert.equal(original.views[0].tree.attrs.viewBox, '1 2 3 4')
  const custom = await guest(t, { components: { SVG: 'return <b>host</b>' } })
  assert.equal(texts(render(custom, '<SVG/>').views[0].tree), 'host')
  assert.match(render(vm, '<SVG><foreignObject/></SVG>').views[0].error, /Unsupported element/)
})
test('invalid appended JSX keeps live hook cells, closures and subscriptions, never a stale success', async (t) => {
  const vm = await guest(t)
  const head =
    'const [n,set]=useState(1);const [linked,share]=useValue("linked",1);const click=useCallback(()=>{set(v=>v+1);share(v=>v+1)},[]);return <Stack><Button onClick={click}>Count {n} / {linked}</Button>'
  const sibling =
    'const [linked,set]=useValue("linked",1);return <Button onClick={()=>set(n=>n+1)}>Other {linked}</Button>'
  const first = render(vm, { code: head, pending: true }, sibling)
  const pick = (v) => visit(v.tree).find((n) => n.tag === 'button').events.onClick
  const click = pick(first.views[0]),
    other = pick(first.views[1])
  assert.equal(input(vm, click).choices.linked, 2)
  const invalid = head + '<Missing/></Stack>'
  render(vm, { code: invalid, pending: true }, sibling)
  assert.equal(input(vm, click).choices.linked, 3)
  const final = render(vm, invalid, sibling)
  assert.match(final.views[0].warning, /Missing/)
  const dependent = input(vm, other)
  assert.equal(texts(dependent.views[0].tree), 'Count 3 / 4')
  assert.ok(dependent.views[0].warning)
  for (const append of [
    '<b onClick={()=>',
    '<script>bad</script></Stack>',
    '{useValue("leak",5)[0]}<span>{missingVariable}</span></Stack>',
  ]) {
    const bad = render(vm, head + append, sibling)
    assert.equal(bad.views[0].id, 'b0')
    assert.ok(bad.views[0].warning)
    assert.equal(bad.choices.leak, undefined)
  }
  const fixed = render(vm, head + '<Caption>Done</Caption></Stack>', sibling)
  assert.equal(texts(fixed.views[0].tree), 'Count 3 / 4Done')
  assert.equal(fixed.views[0].warning, undefined)
  const result = input(vm, click)
  assert.equal(texts(result.views[0].tree), 'Count 4 / 5Done')
  assert.equal(texts(result.views[1].tree), 'Other 5')
  const replaced = render(vm, 'return <Missing/>', sibling)
  assert.ok(replaced.views[0].error)
  assert.equal(replaced.views[0].warning, undefined)
  assert.deepEqual(input(vm, click).views, [])
})
test('rejected first renders leave no handlers or choices, and hard limits drop a prefix', async (t) => {
  const vm = await guest(t)
  const bad = render(vm, 'const [x]=useValue("unpublished",123);return <Unknown/>')
  assert.ok(bad.views[0].error)
  assert.deepEqual(bad.choices, {})
  const first = render(vm, { code: controls, pending: true })
  const slider = visit(first.views[0].tree).find((n) => n.attrs?.type === 'range').events.onChange
  const tooLong = render(vm, controls + ' '.repeat(limits.characters))
  assert.ok(tooLong.views[0].error)
  assert.equal(tooLong.views[0].warning, undefined)
  assert.deepEqual(input(vm, slider, 6).views, [])
})
