Light bends **away from the normal** when it leaves water. Drag the source in the lower half to see what happens near the critical angle.

```openblocks
const en=!locale.startsWith("zh")
const [angle,setAngle]=useValue("angle",36)
const [n,select]=useValue("index",1.333)
const rad=Math.PI/180, incident=angle*rad
const s=n*Math.sin(incident), reflected=s>1
const limit=Math.asin(1/n)/rad
const out=Math.asin(Math.min(1,s))
const source=[220-118*Math.sin(incident),140+118*Math.cos(incident)]
const target=[220+128*Math.sin(out),140-128*Math.cos(out)]
const bounce=[220+118*Math.sin(incident),140+118*Math.cos(incident)]
const medium=n===1.333?(en?"Water":"水"):(en?"Glass":"玻璃")
return <Stack gap={15}>
 <Row justify="between"><Tabs value={n} options={[{value:1.333,label:en?"Water":"水"},{value:1.5,label:en?"Glass":"玻璃"}]} onChange={select}/>
 <Badge tone={reflected?"warn":"good"}>{reflected?(en?"Total reflection":"全反射"):(en?"Refraction":"折射")}</Badge></Row>
 <Scene w={440} h={280} label={en?"Ray at a boundary":"光的折射与全反射"} bg={["#101322","#222949"]}
  onPoint={(x,y)=>{if(y>141)setAngle(Math.round(Math.min(89,Math.max(0,Math.atan2(220-x,y-140)/rad))))}}>
  <Gradient id="depth" colors={["#16668a","#102c58"]}/>
  <rect y={140} width={440} height={140} fill="url(#depth)"/>
  <line x1={0} x2={440} y1={140} y2={140} stroke="#65cbea"/>
  <line x1={220} x2={220} y1={10} y2={270} stroke="#adcee3" strokeDasharray="4 5" opacity={.6}/>
  <Label x={20} y={22} textAnchor="start" color="#e5ecfe">{en?"Air":"空气"} · 1.00</Label>
  <Label x={20} y={258} textAnchor="start" color="#b1e5fc">{medium} · {n}</Label>
  <Arrow from={source} to={[220,140]} color="#ffe29d" width={3}/>
  <circle cx={source[0]} cy={source[1]} r={14} fill="#ffd068" opacity={.22}/>
  <circle cx={source[0]} cy={source[1]} r={7} stroke="#fff7da" strokeWidth={2} fill="#ffcf66"/>
  {!reflected&&<Arrow from={[220,140]} to={target} color="#87f9ea" width={3}/>}
  <g opacity={reflected?1:.24}><Arrow from={[220,140]} to={bounce} color="#ffce86" width={reflected?3:1.6}/></g>
  <circle cx={220} cy={140} r={4} fill="#fff"/>
 </Scene>
 <Slider label={en?"Incidence":"入射角"} min={0} max={89} value={angle} unit="°" onChange={setAngle}/>
 <Grid><Metric label={en?"Critical angle":"临界角"} value={limit.toFixed(1)+"°"}/>
 <Metric label={en?"Refracted angle":"折射角"} value={reflected?"—":(out/rad).toFixed(1)+"°"}/></Grid>
 <Text>{reflected?(en?"No transmitted ray. The light reflects back into the medium.":"光线全部反射回原来的介质，空气中没有出射光线。"):(en?"The faint ray shows partial reflection. Increase the angle to "+Math.ceil(limit)+"° to see total reflection.":"浅色光线表示部分反射。把入射角增至 "+Math.ceil(limit)+"°，观察全反射。")}</Text>
</Stack>
```

Angles are measured from the dotted normal. This sketch uses Snell’s law with an air index of 1. Ray brightness is illustrative.
