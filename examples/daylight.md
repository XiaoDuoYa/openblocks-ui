Seasons change the **height of the Sun** and **how long it stays above the horizon**. Compare June and December at the same latitude, then cross the equator.

```openblocks
const en=!locale.startsWith("zh")
const [lat,latitude]=useValue("latitude",40)
const [day,season]=useValue("day",172)
const [hour,clock]=useValue("time",15)
const {sin,cos,tan,acos,asin,PI,min,max}=Math
const rad=PI/180,phi=lat*rad
const g=2*PI*(day-1)/365
const dec=.006918-.399912*cos(g)+.070257*sin(g)-.006758*cos(2*g)+.000907*sin(2*g)-.002697*cos(3*g)+.00148*sin(3*g)
const bound=v=>min(1,max(-1,v))
const span=24*acos(bound(-tan(phi)*tan(dec)))/PI
const angle=t=>asin(bound(sin(phi)*sin(dec)+cos(phi)*cos(dec)*cos((t-12)*PI/12)))/rad
const x=t=>18+400*t/24,y=t=>122-1.11*angle(t)
const path=Array.from({length:97},(_,i)=>x(i/4).toFixed(1)+","+y(i/4).toFixed(1)).join(" ")
const high=angle(hour),night=high<0
const colors=night?["#101a3d","#775888","#192038"]:high<15?["#77659f","#ffbc7d","#292147"]:["#125a9f","#9cddf2","#2b536b"]
const position=v=>v===0?(en?"Equator":"赤道"):en?Math.abs(v)+"° "+(v>0?"N":"S"):(v>0?"北纬 ":"南纬 ")+Math.abs(v)+"°"
const dates=en?["Mar 21","Jun 21","Sep 23","Dec 21"]:["3 月","6 月","9 月","12 月"]
const total=Math.round(span*60)
return <Stack panel gap={14}>
 <Row justify="between"><Heading>{en?"A year of sunlight":"一年中的阳光"}</Heading>
 <Badge tone="good">{span===0?(en?"Polar night":"极夜"):span===24?(en?"Midnight sun":"极昼"):position(lat)}</Badge></Row>
 <Tabs label={en?"Date":"日期"} options={[80,172,266,355].map((value,i)=>({value,label:dates[i]}))} value={day} onChange={season}/>
 <Scene w={436} h={234} label={en?"Solar elevation over one day":"全天太阳高度角变化"} onPoint={u=>clock(Math.max(0,Math.min(23,Math.round((u-18)*24/400))))} bg={colors}>
  <Gradient id="halo" radial colors={[["#fffcd5",0,.75],["#ffe4a2",1,0]]}/>
  {night&&<Dots n={65} r={.8} color="#ffeada" point={(i,t,r)=>[436*t,r()*112,.2+r()]}/>}
  <rect x={0} y={122} width={436} height={112} fill="#0d213b" opacity={.76}/>
  <rect x={x(12-span/2)} y={119} width={400*span/24} height={5} rx={2.5} fill="#ffda78"/>
  <polyline points={path} fill="none" stroke="#ffe59c" opacity={.78} strokeWidth={2} strokeDasharray="5 4"/>
  <line x1={x(hour)} x2={x(hour)} y1={122} y2={y(hour)} stroke="#fff" strokeWidth={1.2} strokeDasharray="2 3"/>
  {!night&&<circle cx={x(hour)} cy={y(hour)} r={33} fill="url(#halo)"/>}
  <circle cx={x(hour)} cy={y(hour)} r={9} stroke="#fff4bc" strokeWidth={2} fill={night?"#223967":"#ffdf67"}/>
  <Label x={18} y={108} textAnchor="start" color={night?"#fef6de":"#134569"} size={14}>{en?"Horizon":"地平线"}</Label>
  {[0,6,12,18,24].map(t=><Label key={t} x={x(t)} y={218} size={14} color="#d2dfed">{String(t).padStart(2,"0")}</Label>)}
 </Scene>
 <Grid><Metric label={en?"Daylight":"白昼时长"} value={Math.floor(total/60)+" h "+total%60+" m"}/>
 <Metric label={en?"Solar elevation":"太阳高度角"} value={high.toFixed(1)+"°"}/></Grid>
 <Slider label={en?"Latitude":"纬度"} min={-80} max={80} value={lat} onChange={latitude} format={position}/>
 <Slider label={en?"Local solar time":"当地太阳时"} min={0} max={23} value={hour} onChange={clock} format={v=>String(v).padStart(2,"0")+":00"}/>
 <Row><Chip selected={lat===0} onClick={()=>latitude(0)}>{en?"Equator":"赤道"}</Chip><Chip selected={lat===70} onClick={()=>latitude(70)}>70° N</Chip><Chip selected={lat===-70} onClick={()=>latitude(-70)}>70° S</Chip></Row>
</Stack>
```

The curve shows solar elevation over 24 hours. The gold segment is daylight. This geometric model uses local solar time and ignores atmospheric refraction and terrain.
