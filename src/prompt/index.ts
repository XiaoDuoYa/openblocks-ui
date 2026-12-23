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

const minimal = `[OpenBlocks v1]
Use regular Markdown for simple requests. When changing an input helps a decision or explanation, put a working UI directly between paragraphs. Start and end each fence on its own line. Inside write a JSX function body. Built-in useState, useValue(key, initial) shared across blocks of one answer. For plots use Chart. For drawings use Scene or lowercase <svg viewBox="0 0 320 130">. No imports, browser APIs, network or external actions. Reply in the user's language.
\`\`\`openblocks
const [n,setN]=useValue("n",3)
return <Stack><Slider label="Count" min={1} max={10} value={n} onChange={setN}/><Metric label="Double" value={n*2}/></Stack>
\`\`\``

const standard = `Keep fixed facts in prose. Put the first control early. Derive changing results and explanations from the same state. Check units, empty states and boundary values. Use verified inputs or label assumptions. Prefer quiet native controls, one focal result, short labels, breathing room. Avoid nested cards. Use an optional brief invitation only if it helps. Use useState for transient inputs. The locale string and reducedMotion flag are available. Built-ins accept values directly in onChange. Native inputs receive events.
Stack Row Grid Box Heading Caption Text Metric Badge Button(onClick) Slider Input Checkbox(checked) Tabs(options) Progress(value,max) Chart(data,labels) Table(columns,rows) Scene(w,h,label) with native <rect>, <text>, Arrow and Motion. Set Metric tone to "good", "warn" or "bad" for status. Theme colors var(--ink), var(--muted), var(--accent), var(--panel). Avoid viewport heights. Never claim a local control changed external data.`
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
  return original.includes('[OpenBlocks v1]')
    ? original
    : [original, getSystemPrompt(mode)].filter(Boolean).join('\n\n')
}
