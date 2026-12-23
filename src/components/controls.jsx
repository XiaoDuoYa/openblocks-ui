// Bundled as source for an isolated JSX runtime. The bridge is a tree of
// plain elements and event identifiers, never DOM nodes or host callbacks.
function createControls(React, useValue, en) {
  const { useState } = React
  const classes = (...names) => names.filter(Boolean).join(' ')
  const list = (xs) =>
    Array.isArray(xs) ? xs.flat().filter((x) => x != null && x !== false) : xs == null ? [] : [xs]
  const option = (o) =>
    o && typeof o === 'object'
      ? { label: o.label ?? o.value, value: o.value ?? o.label }
      : { label: o, value: o }
  const clamp = (x, a, b) => Math.min(b, Math.max(a, Number(x) || 0))
  const Layout =
    (kind, tag = 'div') =>
    ({
      children,
      gap,
      cols,
      columns,
      min,
      align,
      justify,
      wrap,
      panel,
      muted,
      tone,
      style,
      className,
      ...p
    }) => {
      const count = Math.round(clamp(cols ?? columns ?? 2, 1, 12))
      const template = min
        ? 'repeat(auto-fit,minmax(min(100%,' + clamp(min, 48, 600) + 'px),1fr))'
        : 'repeat(auto-fit,minmax(min(100%,max(min(112px, 100%),calc((100% - ' +
          (count - 1) +
          ' * var(--ui-gap)) / ' +
          count +
          '))),1fr))'
      return React.createElement(
        tag,
        {
          ...p,
          'data-tone': tone,
          className: classes('ui-' + kind, panel && 'ui-panel', muted && 'muted', className),
          style: {
            ...(gap != null ? { '--ui-gap': clamp(gap, 0, 48) + 'px' } : {}),
            ...(kind === 'grid' ? { gridTemplateColumns: template } : {}),
            alignItems: align,
            justifyContent: justify === 'between' ? 'space-between' : justify,
            flexWrap: wrap === false ? 'nowrap' : undefined,
            ...style,
          },
        },
        children,
      )
    }
  const Stack = Layout('stack'),
    Row = Layout('row'),
    Box = Layout('box'),
    Grid = Layout('grid'),
    Overlay = Layout('overlay'),
    Scroll = Layout('scroll')
  const Text = Layout('text', 'div'),
    Heading = Layout('heading', 'h3'),
    Caption = Layout('caption', 'small')
  const Divider = () => <hr className="ui-rule" />
  const Spacer = ({ size = 8 }) => <div style={{ minHeight: size, flex: 1 }} />
  const Badge = ({ tone, color, children, label }) => (
    <span className="ui-badge" data-tone={tone ?? { green: 'good', orange: 'warn', red: 'bad' }[color]}>
      {children ?? label}
    </span>
  )
  const Icon = ({ name, size = 16 }) => <ob-icon name={name} width={size} />
  const Avatar = ({ name = '', src }) =>
    src ? (
      <img className="ui-avatar" src={src} alt={name} />
    ) : (
      <span className="ui-avatar">{Array.from(name)[0]}</span>
    )
  const Image = ({ alt = '', ...props }) => <img alt={alt} {...props} />
  const Metric = ({ label, value, unit, children, tone, large }) => (
    <div className="ui-metric" data-tone={tone} data-large={large}>
      {label && <small>{label}</small>}
      <strong>
        {value ?? children}
        {unit && <small> {unit}</small>}
      </strong>
    </div>
  )
  const Figure = ({ caption, children }) => (
    <figure className="ui-figure">
      {children}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
  function Units({ value, max, baseline = 0, cols, label }) {
    const count = Math.round(clamp(max, 1, 120)),
      used = clamp(value, 0, count)
    // Prefer a small number of even rows. Leave a partial last row for primes.
    const width = cols
      ? clamp(cols, 1, 24)
      : count <= 16
        ? count
        : ([12, 10, 9, 8, 7, 6].find((k) => count % k === 0) ?? Math.min(12, Math.ceil(count / 2)))
    return (
      <div
        className="ui-units"
        role="img"
        aria-label={(label ? label + ' ' : '') + used + ' / ' + count}
        style={{ gridTemplateColumns: 'repeat(' + width + ', minmax(0, 1fr))' }}
      >
        {Array.from({ length: count }, (_, i) => (
          <i key={i} data-fill={i >= used ? 'empty' : i < baseline ? 'baseline' : 'active'} />
        ))}
      </div>
    )
  }
  const Button = ({ variant, selected, label, children, className, ...props }) => (
    <button
      type="button"
      className={classes('ui-btn', className)}
      data-variant={variant}
      aria-pressed={selected}
      {...props}
    >
      {children ?? label}
    </button>
  )
  const Chip = ({ selected, onChange, onClick, ...props }) => (
    <Button
      {...props}
      selected={selected}
      className="ui-chip"
      onClick={(e) => {
        onChange?.(!selected)
        onClick?.(e)
      }}
    />
  )
  const field = (label, control) =>
    label ? (
      <label className="ui-field">
        <span>{label}</span>
        {control}
      </label>
    ) : (
      control
    )
  function Slider({
    label,
    min = 0,
    max = 100,
    step = 1,
    unit = '',
    format,
    value,
    onChange,
    disabled,
    compact,
    ...p
  }) {
    const [local, save] = useState(min)
    const x = clamp(value ?? local, min, max)
    const change = (v) => {
      const next = Number(clamp(v, min, max).toPrecision(12))
      save(next)
      onChange?.(next)
    }
    const name = label || p['aria-label'] || (en ? 'Value' : '数值')
    const [heading, shown] = typeof label === 'string' ? label.split(/[:：]\s*(?=[-+]?\d)/) : [label]
    const display = typeof format === 'function' ? format(x) : shown || x + (unit ? ' ' + unit : '')
    return (
      <div className="ui-slider" data-compact={!!compact}>
        <div>
          <span>{heading}</span>
          <output>{display}</output>
        </div>
        <div>
          <button
            type="button"
            aria-label={en ? 'Decrease' : '减少'}
            disabled={disabled || x <= min}
            onClick={() => change(x - Number(step))}
          >
            −
          </button>
          <input
            type="range"
            aria-label={name}
            aria-valuetext={String(display)}
            min={min}
            max={max}
            step={step}
            value={x}
            style={{ '--filled': ratio(x - min, max - min) * 100 + '%' }}
            disabled={disabled}
            {...p}
            onChange={(e) => change(e.target.value)}
          />
          <button
            type="button"
            aria-label={en ? 'Increase' : '增加'}
            disabled={disabled || x >= max}
            onClick={() => change(x + Number(step))}
          >
            +
          </button>
        </div>
      </div>
    )
  }
  const Input = ({ label, onChange, type = 'text', ...p }) =>
    field(
      label,
      <input
        type={type}
        {...p}
        onChange={(e) =>
          onChange?.(
            type === 'number' && e.target.value !== '' ? Number(e.target.value) : e.target.value,
          )
        }
      />,
    )
  const Textarea = ({ label, onChange, ...p }) =>
    field(label, <textarea {...p} onChange={(e) => onChange?.(e.target.value)} />)
  const DatePicker = (p) => <Input type="date" {...p} />
  const TimePicker = (p) => <Input type="time" {...p} />
  const Checkbox = ({ label, children, onChange, checked, value, ...p }) => (
    <label className="ui-check">
      <input
        type="checkbox"
        {...p}
        checked={checked ?? value}
        onChange={(e) => onChange?.(e.target.checked)}
      />
      {label ?? children}
    </label>
  )
  const Switch = (p) => <Checkbox role="switch" {...p} />
  function Select({ label, options = [], value, onChange, ...p }) {
    const items = options.map(option)
    return field(
      label,
      <select
        {...p}
        value={value == null ? undefined : items.findIndex((o) => o.value === value)}
        onChange={(e) => onChange?.(items[Number(e.target.value)]?.value)}
      >
        {items.map(({ label }, i) => (
          <option value={i} key={i}>
            {label}
          </option>
        ))}
      </select>,
    )
  }
  function Tabs({ label, options, labels, value, onChange, children, radio = false }) {
    const [at, pick] = useState(0)
    const items = (options ?? labels ?? []).map(option),
      pages = list(children)
    const index = value == null ? at : items.findIndex((o) => o.value === value)
    const choose = (i, v) => {
      pick(i)
      onChange?.(v)
    }
    return (
      <Stack gap={10}>
        <div role="group" aria-label={label} className={radio ? 'ui-radio' : 'ui-tabs'}>
          {items.map((o, i) => (
            <button key={i} type="button" aria-pressed={i === index} onClick={() => choose(i, o.value)}>
              {o.label}
            </button>
          ))}
        </div>
        {pages[index]}
      </Stack>
    )
  }
  const Radio = (p) => <Tabs radio {...p} />
  function Carousel({ children }) {
    const pages = list(children),
      [i, pick] = useState(0)
    return (
      <Stack>
        {pages[i]}
        <Row justify="between">
          <Button disabled={!i} onClick={() => pick(i - 1)}>
            {en ? 'Previous' : '上一页'}
          </Button>
          <Caption>
            {i + 1} / {pages.length}
          </Caption>
          <Button disabled={i + 1 >= pages.length} onClick={() => pick(i + 1)}>
            {en ? 'Next' : '下一页'}
          </Button>
        </Row>
      </Stack>
    )
  }
  const Accordion = ({ title, children, open }) => (
    <details open={open}>
      <summary>{title}</summary>
      {children}
    </details>
  )
  const Sheet = ({ open, onClose, title, children }) =>
    open ? (
      <Box panel role="region" aria-label={title}>
        <Row justify="between">
          <Heading>{title}</Heading>
          <Button variant="ghost" onClick={onClose}>
            {en ? 'Close' : '关闭'}
          </Button>
        </Row>
        {children}
      </Box>
    ) : null
  const ratio = (v, max) => clamp(Number(v) / (Number(max) || 1), 0, 1)
  const Progress = ({ value, max = 100, label }) => (
    <Stack gap={6}>
      {label && <Caption>{label}</Caption>}
      <progress aria-label={label} value={ratio(value, max)} max={1} />
    </Stack>
  )
  function Ring({ label, value, max = 100 }) {
    const x = ratio(value, max)
    return (
      <Row>
        <svg width="56" height="56" viewBox="0 0 56 56">
          <circle cx={28} cy={28} r={24} fill="none" stroke="var(--line)" strokeWidth={5} />
          <circle
            cx={28}
            cy={28}
            r={24}
            fill="none"
            stroke="var(--accent)"
            strokeWidth={5}
            pathLength={100}
            strokeDasharray={100 * x + ' 100'}
            transform="rotate(-90 28 28)"
          />
        </svg>
        <Metric label={label} value={Math.round(x * 100) + '%'} />
      </Row>
    )
  }
  const Table = ({ columns = [], rows = [] }) => (
    <Scroll>
      <table>
        <thead>
          <tr>
            {columns.map((v, i) => (
              <th key={i}>{v}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c, j) => (
                <td key={j}>{Array.isArray(r) ? r[j] : r[c]}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Scroll>
  )
  // The plot stretches horizontally. Type, point radii and hit targets don't.
  function Chart({
    data = [],
    series,
    labels = [],
    kind = 'line',
    type,
    value,
    onChange,
    unit = '',
    label,
    format,
  }) {
    const [at, pick] = useState(null)
    const bar = (type || kind) === 'bar'
    const palette = ['var(--accent)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)']
    const source = Array.isArray(series) && series.length ? series : [{ data }]
    const rows = source.slice(0, 4).map((s, j) => ({
      label: s?.label ?? '',
      color: s?.color || palette[j],
      nums: (Array.isArray(s?.data) ? s.data : []).slice(0, 120).map((v) => {
        const x = v && typeof v === 'object' ? v.value : v
        return (typeof x === 'number' || (typeof x === 'string' && x.trim())) && Number.isFinite(+x)
          ? +x
          : null
      }),
    }))
    const all = rows.flatMap((s) => s.nums).filter((v) => v != null)
    if (!all.length) return <Caption>{en ? 'No data' : '暂无数据'}</Caption>
    const length = Math.max(...rows.map((s) => s.nums.length))
    const i = Math.round(clamp(value ?? at ?? length - 1, 0, length - 1))
    const name = (j) => String(labels?.[j] ?? data?.[j]?.label ?? j + 1)
    const show = (n) => (n == null ? '–' : typeof format === 'function' ? format(n) : n + unit)
    const read = name(i) + '  ' + rows.map((s) => s.label + ' ' + show(s.nums[i])).join(', ')
    const min = Math.min(...all),
      max = Math.max(...all)
    const pad = min === max ? Math.abs(max) * 0.1 || 1 : (max - min) * 0.1
    const quantum = 10 ** Math.floor(Math.log10(pad * 2))
    const bottom = Math.floor((min - pad * 0.5) / quantum) * quantum
    const top = Math.ceil((max + pad * 0.5) / quantum) * quantum
    const low = bar ? Math.min(min, 0) : min >= 0 ? Math.max(0, bottom) : bottom
    const high = bar ? Math.max(max, 0) || (low ? 0 : 1) : max <= 0 && min < 0 ? Math.min(0, top) : top
    const span = high - low || 1
    const x = (j) => ((j + 0.5) * 100) / length
    const y = (v) => ((high - v) * 100) / span
    const tick = (v) => String(+v.toPrecision(4))
    const mid = high > 0 && low < 0 && y(0) > 24 && y(0) < 76 ? 0 : (high + low) / 2
    const marks = [high, mid, low]
    const steps = Math.min(length, 6)
    const index = (j) => Math.round((j * (length - 1)) / (steps - 1 || 1))
    return (
      <div className="ui-chart" role="group" aria-label={label || (en ? 'Chart' : '图表')}>
        <div className="ui-readout">
          <span>{name(i)}</span>
          {rows.map((s, k) => (
            <span key={k}>
              {rows.length > 1 && <i style={{ backgroundColor: s.color }} />}
              {s.label && <span>{s.label}</span>}
              <b>{show(s.nums[i])}</b>
            </span>
          ))}
        </div>
        <div className="ui-plot">
          <div className="ui-y" aria-hidden="true">
            {marks.map((v, k) => (
              <span key={k} style={{ top: y(v) + '%' }}>
                {tick(v)}
              </span>
            ))}
          </div>
          <div className="ui-track">
            <svg
              viewBox="0 0 100 100"
              width="100%"
              height="100%"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              {marks.map((v, k) => (
                <line
                  key={k}
                  x1={0}
                  x2={100}
                  y1={y(v)}
                  y2={y(v)}
                  stroke="var(--line)"
                  vectorEffect="non-scaling-stroke"
                  strokeDasharray={v === 0 ? 'none' : '3 3'}
                />
              ))}
              {low < 0 && high > 0 && mid !== 0 && (
                <line
                  x1={0}
                  x2={100}
                  y1={y(0)}
                  y2={y(0)}
                  stroke="var(--muted)"
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {!bar && (
                <line
                  x1={x(i)}
                  x2={x(i)}
                  y1={0}
                  y2={100}
                  stroke="var(--muted)"
                  opacity={0.45}
                  vectorEffect="non-scaling-stroke"
                />
              )}
              {rows.map(({ nums, color }, k) => {
                if (bar) {
                  const width = 68 / length / rows.length
                  return (
                    <g key={k} fill={color}>
                      {nums.map(
                        (v, j) =>
                          v != null && (
                            <rect
                              key={j}
                              x={x(j) - 34 / length + width * k}
                              y={Math.min(y(0), y(v))}
                              width={width * 0.93}
                              height={Math.abs(y(v) - y(0))}
                              opacity={i === j ? 1 : 0.48}
                            />
                          ),
                      )}
                    </g>
                  )
                }
                let line = '',
                  points = ''
                nums.forEach((v, j) => {
                  if (v == null) return
                  const xy = x(j) + ',' + y(v)
                  line += (nums[j - 1] == null ? 'M' : 'L') + xy
                  if (length <= 24 || (nums[j - 1] == null && nums[j + 1] == null))
                    points += 'M' + xy + 'h0'
                })
                return (
                  <g key={k} fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
                    <path d={line} vectorEffect="non-scaling-stroke" strokeWidth={2.25} />
                    <path d={points} vectorEffect="non-scaling-stroke" strokeWidth={4} />
                  </g>
                )
              })}
            </svg>
            {!bar &&
              rows.map(
                ({ nums, color }, k) =>
                  nums[i] != null && (
                    <i
                      key={k}
                      className="ui-point"
                      style={{ left: x(i) + '%', top: y(nums[i]) + '%', backgroundColor: color }}
                    />
                  ),
              )}
            {length > 1 && (
              <input
                type="range"
                min={0}
                max={length - 1}
                step={1}
                value={i}
                aria-label={label || (en ? 'Data point' : '数据点')}
                aria-valuetext={read}
                style={{ '--half': 50 / length + '%' }}
                onChange={(e) => {
                  const j = Number(e.target.value)
                  pick(j)
                  onChange?.(j)
                }}
              />
            )}
            <div className="ui-x" data-dense={length > 9} aria-hidden="true">
              {Array.from({ length: steps }, (_, j) => {
                const k = index(j)
                return (
                  <span key={k} style={{ left: x(k) + '%' }}>
                    {name(k)}
                  </span>
                )
              })}
            </div>
          </div>
        </div>
        {(source.length > 4 || source.some((s) => s?.data?.length > 120)) && (
          <Caption>
            {en
              ? 'Partial chart. Up to 4 series and 120 values per series.'
              : '仅显示部分数据，最多 4 组，每组 120 个值。'}
          </Caption>
        )}
      </div>
    )
  }
  return {
    Stack,
    Row,
    Box,
    Grid,
    Overlay,
    Scroll,
    Divider,
    Spacer,
    Text,
    Heading,
    Caption,
    Badge,
    Icon,
    Avatar,
    Image,
    Metric,
    Figure,
    Units,
    Button,
    Chip,
    Slider,
    Input,
    Textarea,
    Select,
    DatePicker,
    TimePicker,
    Checkbox,
    Switch,
    Tabs,
    Radio,
    Carousel,
    Accordion,
    Sheet,
    Progress,
    Ring,
    Table,
    Chart,
    useValue,
  }
}
