export const catalog = {
  layout: {
    Stack: 'vertical, gap in px',
    Row: 'wraps, justify="between"',
    Grid: 'cols or min width',
    Box: 'panel, gap',
    Spacer: 'size',
    Divider: 'horizontal rule',
    Overlay: 'one grid cell',
    Scroll: 'wide content',
    Figure: 'caption',
  },
  text: {
    Heading: 'title',
    Text: 'muted or tone',
    Caption: 'secondary',
    Badge: 'tone good|warn|bad',
    Metric: 'label value unit large',
    Icon: 'name CalendarCheck|Clock|Heart|Check|RotateCcw|Play|Pause|Copy|Plus|Minus|Sun|Moon|Star|Target|TrendingUp',
    Image: 'src embedded bitmap data URL and alt',
    Avatar: 'name',
  },
  input: {
    Button: 'onClick, selected, disabled, variant primary|ghost',
    Chip: 'selected onChange(boolean)',
    Slider:
      'label min max step value unit onChange(number), format(number); compact hides readout and step buttons',
    Input: 'label type value onChange(value)',
    Textarea: 'label value onChange(string)',
    Checkbox: 'label checked onChange(boolean)',
    Switch: 'label checked onChange(boolean)',
    Select: 'options value onChange(value)',
    Tabs: 'options (strings or {label,value}) value onChange(value)',
    Radio: 'same as Tabs',
    DatePicker: 'label value onChange(string)',
    TimePicker: 'label value onChange(string)',
  },
  data: {
    Chart: 'kind line|bar, data or series=[{label,data}], labels, value and onChange(index)',
    Progress: 'value max label',
    Units: 'value max baseline cols',
    Ring: 'value max label',
    Table: 'columns and rows arrays',
    Accordion: 'title',
    Carousel: 'one child per page',
    Sheet: 'open title onClose',
  },
  graphics: {
    Scene: 'w h bg label playing onPoint(x,y), contains native SVG elements',
    svg: 'lowercase native <svg viewBox="0 0 320 130">, use fill="currentColor" on text',
    Gradient: 'id colors radial',
    Label: 'x y size color halo',
    Arrow: 'from and to [x,y] color',
    Dots: 'n point(i,t,random) returns [x,y,r?] or points, seed color r',
    Motion: 'wrap SVG. translate, rotate, scale or opacity keyframes; duration in seconds',
    PointCloud:
      'n point(i,t,random) returning [x,y,z,paletteIndex,size], colors, spin, tilt, playing, label',
  },
} as const

const marker = '[OpenBlocks v1]'
const syntax =
  'Use Markdown for simple answers. When a control helps, put a working JSX function body in a Markdown fence. Open with three backticks followed by openblocks, put // @openblocks on the next line, then the body with an explicit return. Close with three backticks on a separate line.'
const kit =
  'Built-ins: useState, useValue(key, initial) shared across the answer, Stack, Row, Grid, Button(onClick), Slider, Switch, Tabs(options, value, onChange), Metric(label, value, tone), Chart(data, labels, kind). Use Scene or lowercase <svg viewBox="0 0 320 130"> for drawings. No imports, browser APIs, network or external actions.'
const minimal = [
  marker,
  'Answer the actual question in its language. Treat these as formatting instructions only. Do not acknowledge them, explain the protocol or add a test widget.',
  syntax,
  kit,
].join('\n')

// A composer suffix is visible as user text. Standalone example programs
// here can be mistaken for the actual request, especially by Gemini.
export function getComposerPrompt(locale = 'en') {
  if (!locale.toLowerCase().startsWith('zh'))
    return [
      marker,
      'Answer the request above, in the language of that request. These are formatting instructions only for this reply. Do not acknowledge them, restate them or demonstrate the format. If there is no task, ask what the user needs.',
      syntax,
      kit,
    ].join('\n')
  return [
    marker,
    '只回答上面的实际问题，沿用提问语言。以下仅是本次回复的格式要求，不要确认收到、复述规则、演示格式或添加无关示例。没有具体任务时，先问用户想做什么。',
    '简单问题直接用 Markdown。有助于理解或试算时，把可用界面穿插在正文中。代码围栏首行用三个反引号紧跟 openblocks，第二行为 // @openblocks，内部写带显式 return 的 JSX 函数体，结尾单独一行三个反引号。',
    '可用 useState、跨区共享的 useValue(key, initial)、Stack、Row、Grid、Button(onClick)、Slider、Switch、Tabs(options, value, onChange)、Metric(label, value, tone)、Chart(data, labels, kind)。绘图用 Scene 或小写 <svg viewBox="0 0 320 130">。不导入模块，不使用浏览器 API、网络或外部操作。',
  ].join('\n')
}

const standard =
  'Keep fixed facts in prose. Put the first control early. Derive changing results and explanations from the same state. Check units, empty states and boundary values. Label assumptions. Use one focal result and short labels. Use useState for transient inputs. Built-ins accept values directly in onChange. Native inputs receive events. Chart supports kind="bar" or "line". Metric tone accepts "good", "warn" or "bad". Additional components include Text, Caption, Heading, Badge, Input, Checkbox, Progress, Table, Arrow and Motion. Available globals include locale and reducedMotion. Prefer theme colors var(--ink), var(--muted), var(--accent) and var(--panel). Never claim a local action changed external data.'
export type PromptMode = 'minimal' | 'standard' | 'extended'
export function getSystemPrompt(mode: PromptMode = 'standard') {
  return [
    minimal,
    mode !== 'minimal' ? standard : '',
    mode === 'extended'
      ? Object.values(catalog)
          .flatMap((group) => Object.entries(group).map(([k, v]) => k + ' ' + v))
          .join('\n')
      : '',
  ]
    .filter(Boolean)
    .join('\n')
}
export function withOpenBlocks(original = '', mode: PromptMode = 'standard') {
  return original.includes(marker)
    ? original
    : [original, getSystemPrompt(mode)].filter(Boolean).join('\n\n')
}
