// Runs inside the isolated JSX environment. A factory adds composable elements
// and pure helpers. No DOM, host functions, asset fetches or business objects.
function createGraphics({ React, en, components }) {
  const clamp = (x, min, max) => Math.min(max, Math.max(min, Number(x) || 0))
  // Re-sampling after a state change must not shuffle the artwork.
  function repeat(n, sample, seed = 1) {
    n = Math.floor(clamp(n, 0, 16000))
    let state = seed | 0
    const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
    return Array.from({ length: n }, (_, i) => sample(i, i / Math.max(n - 1, 1), random))
  }

  // Convenience for ordinary SVG gradients. Stops can be colors or
  // [color, offset from 0 to 1, opacity]. Works in raw <svg> too.
  function Gradient({ id, colors, radial = false, ...props }) {
    if (!id || !Array.isArray(colors) || !colors.length) return null
    const stops = colors.slice(0, 32)
    const G = radial ? 'radialGradient' : 'linearGradient'
    return (
      <defs>
        <G id={id} {...(radial ? {} : { x2: 0, y2: 1 })} {...props}>
          {stops.map((stop, i) => {
            const [color, at, opacity] = Array.isArray(stop) ? stop : [stop]
            return (
              <stop
                key={i}
                offset={at ?? i / Math.max(1, stops.length - 1)}
                stopColor={color}
                stopOpacity={opacity}
              />
            )
          })}
        </G>
      </defs>
    )
  }

  function Scene({
    w = 400,
    h = 220,
    bg = 'var(--panel)',
    label,
    onPoint,
    playing,
    children,
    style,
    ...props
  }) {
    const id = React.useId()
    w = clamp(w, 1, 8192)
    h = clamp(h, 1, 8192)
    const point = (e) =>
      onPoint(clamp(e.offsetX / e.width, 0, 1) * w, clamp(e.offsetY / e.height, 0, 1) * h)
    const drag = onPoint
      ? {
          onPointerDown: point,
          onPointerMove: (e) => {
            if (e.buttons) point(e)
          },
          'data-drag': 'true',
        }
      : {}
    return (
      <svg
        viewBox={'0 0 ' + w + ' ' + h}
        width="100%"
        className="ui-scene"
        style={{ aspectRatio: w + ' / ' + h, ...style }}
        role="img"
        aria-label={label}
        data-playing={playing}
        data-wide={w >= 600}
        {...drag}
        {...props}
      >
        {Array.isArray(bg) && <Gradient id={id} colors={bg} />}
        {bg && <rect width={w} height={h} fill={Array.isArray(bg) ? 'url(#' + id + ')' : bg} />}
        {children}
      </svg>
    )
  }
  function Label({ x, y, size = 14, color = 'var(--ink)', halo, children, ...props }) {
    return (
      <text
        x={x}
        y={y}
        fill={color}
        textAnchor="middle"
        dominantBaseline="central"
        className="ui-annotation"
        fontSize={size}
        style={{ '--type': clamp(size, 6, 96) + 'px' }}
        stroke={halo}
        strokeWidth={halo ? 4 : undefined}
        paintOrder="stroke"
        strokeLinejoin="round"
        {...props}
      >
        {children}
      </text>
    )
  }
  function Arrow({ from, to, color = 'var(--accent)', width = 2, head = 8, ...props }) {
    const [x, y] = from,
      [u, v] = to
    const angle = (Math.atan2(v - y, u - x) * 180) / Math.PI
    const a = Math.min(Math.hypot(u - x, v - y) * 0.5, head)
    return (
      <g
        stroke={color}
        strokeWidth={width}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        {...props}
      >
        <line x1={x} y1={y} x2={u} y2={v} />
        <path
          transform={'translate(' + u + ' ' + v + ') rotate(' + angle + ')'}
          d={'M-' + a + ' -' + a * 0.55 + 'L0 0L-' + a + ' ' + a * 0.55}
        />
      </g>
    )
  }

  // One round-capped subpath per point. A cloud of thousands crosses the
  // bridge as a single node, with no per-point event handlers or React work.
  function Dots({ points, n, point, seed, r = 1.5, color = 'var(--accent)', ...props }) {
    const p = typeof point === 'function' ? repeat(n, point, seed) : points
    if (!Array.isArray(p)) return null
    const round = (x) => Math.round(x * 10) / 10
    const batches = new Map()
    for (const xy of p.slice(0, 16000)) {
      if (!Array.isArray(xy) || !Number.isFinite(xy[0]) || !Number.isFinite(xy[1])) continue
      const radius = Number.isFinite(xy[2])
        ? Math.round(clamp(xy[2], 0.25, 10) * 4) / 4
        : clamp(r, 0.25, 10)
      if (!batches.has(radius)) batches.set(radius, [])
      batches.get(radius).push('M' + round(xy[0]) + ',' + round(xy[1]) + 'h0')
    }
    return (
      <g stroke={color} strokeLinecap="round" fill="none" {...props}>
        {Array.from(batches, ([radius, paths]) => (
          <path key={radius} d={paths.join('')} strokeWidth={radius * 2} />
        ))}
      </g>
    )
  }

  // Drive continuous motion on the SVG timeline, not by re-rendering JSX.
  function Motion({
    translate,
    rotate,
    scale,
    opacity,
    origin,
    duration = 3,
    delay = 0,
    ease,
    loop = true,
    children,
  }) {
    const frames = translate || rotate || scale || opacity
    if (!Array.isArray(frames) || frames.length < 2) return <g>{children}</g>
    const values = frames
      .slice(0, 64)
      .map((v) =>
        Array.isArray(v)
          ? v.join(' ')
          : rotate && Array.isArray(origin)
            ? v + ' ' + origin.join(' ')
            : v,
      )
      .join(';')
    const timing = {
      values,
      dur: clamp(duration, 0.1, 3600) + 's',
      begin: clamp(delay, -3600, 3600) + 's',
      repeatCount: loop ? 'indefinite' : 1,
      fill: 'freeze',
      ...(ease
        ? {
            calcMode: 'spline',
            keySplines: Array(Math.min(frames.length, 64) - 1)
              .fill('.42 0 .58 1')
              .join(';'),
          }
        : {}),
    }
    return (
      <g>
        {opacity ? (
          <animate attributeName="opacity" {...timing} />
        ) : (
          <animateTransform
            attributeName="transform"
            type={translate ? 'translate' : rotate ? 'rotate' : 'scale'}
            {...timing}
          />
        )}
        {children}
      </g>
    )
  }

  function PointCloud({ points, n, point, seed, label, ...props }) {
    // Precision beyond a fraction of a screen pixel only costs bridge space.
    const samples = React.useMemo(() => {
      const raw = typeof point === 'function' ? repeat(n, point, seed) : points
      if (!Array.isArray(raw)) return []
      return raw
        .slice(0, 16000)
        .map((p) =>
          Array.isArray(p)
            ? p
                .slice(0, 9)
                .map((v) =>
                  typeof v === 'number' && Number.isFinite(v)
                    ? Math.round(clamp(v, -1000, 1000) * 10000) / 10000
                    : null,
                )
            : null,
        )
    }, [points, n, point, seed])
    return (
      <ob-point-cloud points={samples} label={label || (en ? '3D points' : '三维点云')} {...props} />
    )
  }
  // Older model prompts listed "SVG" alongside components. Keep their
  // emitted JSX working as native SVG, including host-defined overrides.
  function SVG({ width, height, viewBox, style, children, ...props }) {
    const sized = Number.isFinite(+width) && +width > 0 && Number.isFinite(+height) && +height > 0
    const box = viewBox ?? (sized ? '0 0 ' + Number(width) + ' ' + Number(height) : undefined)
    return (
      <svg
        width={width}
        height={height}
        viewBox={box}
        fill="currentColor"
        style={{ ...(sized && box ? { maxWidth: '100%', height: 'auto' } : {}), ...style }}
        {...props}
      >
        {children}
      </svg>
    )
  }
  return {
    Scene,
    Gradient,
    Arrow,
    Label,
    Dots,
    Motion,
    PointCloud,
    repeat,
    ...(!components?.SVG ? { SVG } : {}),
    ...(!components?.Svg ? { Svg: SVG } : {}),
  }
}
