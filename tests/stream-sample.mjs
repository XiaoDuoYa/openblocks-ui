// Synthetic two-part answer. The controls are usable before the chart arrives.
export const controls = `// @openblocks
const prices = {美式:15,拿铁:22,浓缩:13,茶:12}
const [drink,choose]=useValue("drink","美式")
const [cups,change]=useValue("cups",2)
const [extra,toggle]=useValue("extra",false)
return (
  <Stack>
    <Tabs label="Drink" options={Object.keys(prices)} value={drink} onChange={choose}/>
    <Slider label="Cups" min={1} max={6} value={cups} onChange={change}/>
    <Switch label="Extra" checked={extra} onChange={toggle}/>
    <Metric label="Total" value={(prices[drink]+(extra?2:0))*cups}/>`
export const chart = `
    <SVG width={320} height={130}>
      {Object.keys(prices).map((item,i) => (
        <g key={item}>
          <rect x={15+i*75} y={100-prices[item]*4} width={50} height={prices[item]*4}
                fill={item===drink?"#4f46e5":"#c7d2fe"}/>
          <text x={40+i*75} y={116} textAnchor="middle">{item}</text>
        </g>
      ))}
    </SVG>
  </Stack>
)`
export const start = '\x60\x60\x60openblocks\n'
export const end = '\n\x60\x60\x60\n'
export const unknown = '\n  <UnregisteredGraphic/>\n</Stack>)'
