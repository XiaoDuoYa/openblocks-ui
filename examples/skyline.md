Set the hour and turn off the city lights. The window and the controls below share the same night sky.

```openblocks
const [hour]=useValue("hour",19)
const [power]=useValue("power",true)
const [live]=useValue("live",!reducedMotion)
const en=!locale.startsWith("zh")
const night=hour>=18||hour<6
const magic=night&&!power
const blue=hour>=21||hour<6
const sky=magic?["#090f32","#2d377b","#9263ac"]:blue?["#13183d","#594473","#d58080"]:night?["#343779","#be6a92","#ffbc77"]:["#4795ce","#95d6f6","#ffddac"]
function blocks(width,count,offset,base,shade){
 return repeat(count,(i,t,r)=>{
  const h=30+r()*94,x=i*width+offset
  return <g key={i} transform={"translate("+x+" "+(base-h)+")"}>
   <rect width={width-1} height={h+22} fill={shade}/>
   {i%3===1&&<path d="M4 1V-6h8v7M7 -5v-10" stroke={shade} fill={shade}/>}
   {night&&power&&repeat(Math.floor(h/10)*2,(j,s,rand)=>
    <rect key={j} x={4+(j%2)*(width/2-2)} y={6+Math.floor(j/2)*10} width={width/5} height={4} rx={.7} fill={rand()>.44?"#ffc985":"#fff2c0"} opacity={rand()>.5?.85:.11}/>,i+3)}
  </g>
 },offset+16)
}
return <Stack gap={12}>
 <Scene w={560} h={330} bg={sky} label={en?"A cat above the rooftops":"窗边的小猫与城市夜空"} playing={live}>
  <Gradient id="sun" radial colors={[["#ffedac",0,.8],["#ffe2a3",1,0]]}/>
  {night&&<Dots n={magic?165:52} seed={9} point={(i,t,r)=>[560*r(),196*r(),.3+r()*.8]} color="#fffbdf"/>}
  {!magic&&<g transform={"translate("+(night?420-((hour+6)%24)*18:78+(hour-6)*34)+" "+(night?62:180-118*Math.sin((hour-6)*Math.PI/12))+")"}>
   <circle r={75} fill="url(#sun)"/><circle r={night?19:27} fill="#fff0c4"/>
   {night&&<circle r={17} cx={7} cy={-5} fill={sky[0]}/>}
  </g>}
  {magic&&<g>
   <Motion opacity={[.26,.88,.26]} duration={6}>
    <Dots n={520} point={(i,t,r)=>[560*t,185-166*t+Math.sin(4*t)*14+(r()+r()-1)*64,.35+r()]} color="#ccd3ff"/>
   </Motion>
   <Motion translate={[[-248,84],[568,61]]} duration={23} delay={-10}>
    <Motion translate={[[0,-8],[0,9],[0,-8]]} ease duration={5}>
     <g transform="rotate(-7)">
      <path d="M29 6 Q72 -9 109 -29 Q162 -50 194 -11 Q173 29 112 23 Q70 21 29 6L0 -17L4 7L0 24Z" fill="#91efff" opacity={.095}/>
      <Dots n={250} point={(i,t,r)=>[30+t*160,5-12*t+(r()-.5)*Math.sin(t*Math.PI)**.55*(15+50*t),.7+1.25*r()]} color="#ecfeff"/>
      <Dots n={55} point={(i,t,r)=>[30-29*t,5+(r()>.5?18:-18)*t*r(),.6+r()]} color="#d2fdff"/>
      <Dots n={45} point={(i,t,r)=>[135-t*44-r()*13,12+29*t,.75+r()]} color="#e4faff"/>
      <circle cx={161} cy={-6} r={2.8} fill="#fff2ad"/>
     </g>
    </Motion>
   </Motion>
  </g>}
  <path d="M0 208Q52 170 140 198T345 180T560 189V330H0" fill={night?"#453870":"#7091a7"}/>
  <g opacity={.65}>{blocks(22,27,-9,281,night?"#302a54":"#547993")}</g>
  {blocks(31,19,-5,318,night?"#10172f":"#354360")}
  <path d="M0 308H560V330H0M42 0H48V314H42M507 0H513V314H507" fill="#090f20"/>
  <path d="M136 305Q122 273 137 254L135 234L148 244Q157 241 166 244L177 234L176 256Q191 270 181 309H135Z" fill="#080d1d"/>
  <path d="M173 298Q199 312 221 299T243 305" fill="none" stroke="#080d1d" strokeWidth={9} strokeLinecap="round"/>
  <path d="M136 241L148 246Q157 241 166 246L176 237" fill="none" stroke="#ffca8b" strokeWidth={1.6} opacity={.8}/>
 </Scene>
 <Row justify="between"><Text>{magic?(en?"A constellation has come to visit.":"星鲸来了。"):(night?(en?"Blue hour":"夜幕降临"):(en?"Daylight":"白日晴空"))}</Text><b>{String(hour).padStart(2,"0")}:00</b></Row>
</Stack>
```

The stars are easiest to see after 18:00.

```openblocks
const en=!locale.startsWith("zh")
const [hour,time]=useValue("hour",19)
const [power,lights]=useValue("power",true)
const [live,play]=useValue("live",!reducedMotion)
return <Stack panel>
 <Slider label={en?"Hour":"时间"} min={0} max={23} value={hour} format={x=>String(x).padStart(2,"0")+":00"} onChange={time}/>
 <Row justify="between">
  <Switch label={en?"City lights":"城市灯光"} checked={power} onChange={lights}/>
  <Switch label={en?"Motion":"播放动画"} checked={live} onChange={play}/>
  <Button onClick={()=>{time(22);lights(false)}}><Icon name="Moon"/>{en?"Stargaze":"去看星星"}</Button>
 </Row>
</Stack>
```
