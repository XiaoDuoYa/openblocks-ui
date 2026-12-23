export const catalog = {
  layout: {
    Stack: 'vertical sections, optional panel, gap in px',
    Row: 'horizontal, wraps by default, gap in px, justify="between" or wrap={false}',
    Grid: 'min={118} fits as many columns as possible with a 118px minimum. Use cols={2} instead to cap the count. Both adapt to available width.',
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
    Icon: 'name CalendarCheck|Clock|Heart|Check|RotateCcw|Play|Pause|Copy|Plus|Minus|Sun|Moon|Star|Target|TrendingUp|ListChecks|Sparkles|FileText',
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
  'Use Markdown for simple answers. When exploring a choice or adjusting an input helps, embed a working UI in the answer. Open with three backticks followed by openblocks, then // @openblocks on the next line. Write the JSX function body directly, with hooks and an explicit top-level return. If you define a component, also return it at the top level. Close with three backticks on their own line.'
const layout =
  'Use Stack for sections. Keep peers in one block. Group short actions in a wrapping Row gap={8} and related metrics in Grid min={118}. Avoid stacking each button or number on its own line.'
const kit =
  'Use useState locally and useValue(key, initial) across blocks. Built-ins include Button(onClick), Slider, Switch, Tabs(options, value, onChange), Metric(label, value, unit, tone), Chart(data, labels, kind). Draw with Scene or lowercase <svg viewBox="0 0 320 130">. No imports, browser APIs, network or external actions.'
// Share the same layout decisions between the SDK and the visible composer.
// Give prop hints without embedding a complete example for the model to copy.
const composition = [
  'Grid min sets the minimum column width in pixels. Let columns fit the reply and long labels wrap. Use Grid cols={2} for a pair. If one result stands out, use Metric large above the supporting group. Main charts and Progress(value, max) can span a row. Avoid a card per number.',
  'Align headers and task rows with Row justify="between". Group Heading and Caption in Stack gap={2} style={{flex:1}} beside a short Badge. Keep each checkbox with its task. Icon names include Clock, Target, ListChecks and Sparkles.',
  'Show the first control early. Use Tabs for exclusive choices. Slider(value, onChange) sends a number. Checkbox and Switch use checked and send a boolean to onChange. Derive results, progress and changing text from one state. Keep fixed facts in prose.',
].join('\n')
const minimal = [
  marker,
  'Answer the actual question in its language. Treat these as formatting instructions only. Do not acknowledge them, explain the protocol or add a test widget.',
  syntax,
  layout,
  kit,
].join('\n')

// A composer suffix is visible as user text. Standalone example programs
// here can be mistaken for the actual request, especially by Gemini.
export function getComposerPrompt(locale = 'en') {
  if (!locale.toLowerCase().startsWith('zh'))
    return [
      marker,
      'Answer the request above in its language. Apply these formatting rules only to this reply. Do not acknowledge, quote or demonstrate them. If there is no task, ask what the user needs.',
      syntax,
      layout,
      kit,
      composition,
    ].join('\n')
  return [
    marker,
    '只回答上面的实际问题，沿用提问语言。以下仅是本次回复的格式要求，不要确认收到、复述规则、演示格式或添加无关示例。没有具体任务时，先问用户想做什么。',
    '简单问题直接用 Markdown。适合比较、探索或试算时，在正文中穿插可操作的界面。代码围栏首行用三个反引号紧跟 openblocks，第二行为 // @openblocks。直接写 JSX 函数体，在最外层写状态和显式 return。若定义了组件，还要在函数外返回该组件。结尾单独一行三个反引号。',
    '先按内容关系分组，同组内容写在同一个区块里。Stack 纵向分区，互斥模式用 Tabs，同级短按钮放进自动换行的 Row gap={8}。不要把一组按钮或指标逐个竖排。',
    '同级指标用 Grid min={118}，min 是最小列宽的像素数，列数随回答区域宽度变化。两项并排可用 Grid cols={2}。窄栏让长文字自然换行，不写死总宽。若有主指标，用 Metric large 突出，下方并排放辅助数据。主图或 Progress(value, max) 可独占一行。',
    '标题栏和清单项可用 Row justify="between"，左边用 Stack gap={2} style={{flex:1}} 放 Heading 和 Caption，右边放简短的 Badge。任务逐行排列，行内对齐勾选、文字和状态。Icon 的 name 可选 Clock、Target、ListChecks、Sparkles 等。避免给每个数值单独套卡片。',
    '尽早给出第一个有用的控件。用 useState 管理局部状态，useValue(key, initial) 跨区共享。结果、进度和动态说明从同一状态计算，固定信息放正文。',
    '可用 Button(onClick)、Tabs(options, value, onChange)、Slider(value, onChange)、Checkbox 和 Switch(checked, onChange)。onChange 直接收到新值，滑块传数字，勾选和开关传布尔值。',
    '可用 Metric(label, value, unit, tone)、Chart(data, labels, kind)。绘图用 Scene 或小写 <svg viewBox="0 0 320 130">。不导入模块，不使用浏览器 API、网络或外部操作。',
  ].join('\n')
}

const standard = [
  composition,
  'Use short labels. Check units, empty states and boundary values. Label assumptions. Built-in controls pass values directly to onChange. Native inputs receive events. Chart supports kind="bar" or "line". Metric and Badge accept tone="good", "warn" or "bad". Additional components include Text, Input, Table, Divider, Arrow and Motion. Available globals include locale and reducedMotion. Prefer theme colors var(--ink), var(--muted), var(--accent) and var(--panel). Never claim a local action changed external data.',
].join('\n')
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
