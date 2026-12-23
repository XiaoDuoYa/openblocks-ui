These are **the same 6,400 points** in three different arrangements. Drag to rotate, or change their shape while they move.

```openblocks
const en=!locale.startsWith("zh")
const [mode,select]=useValue("shape",0)
const [scale,zoom]=useValue("zoom",100)
const [moving,play]=useValue("play",!reducedMotion)
const tau=2*Math.PI
const {sin,cos,sqrt}=Math
function sample(i,t,random){
 const a=i%160/160*tau,b=Math.floor(i/160)/40*tau
 const size=random()<.05?1.5:.7+random()*.55
 if(mode===0){
  const u=.95+.32*cos(3*a+.65*sin(b*2))+.10*cos(b)
  const z=.32*sin(3*a+b*.4)+.14*cos(2*b+3*a)
  return [u*cos(a),u*sin(a)*.67,z,.48+.36*sin(a+b*.3)+.13*cos(3*a),size,.018*cos(a),.028*sin(a),.075,a*3+b]
 }
 if(mode===1){
  const u=(2+cos(3*a))*.35+.096*cos(b)
  return [u*cos(2*a),u*sin(2*a),.43*sin(3*a)+.11*sin(b),.5+.48*cos(a+.35*b),size,0,.05,.08,a*6+b]
 }
 const k=i%3,r=sqrt(t)*1.43,q=t*5+k*tau/3+random()*.25/(.13+r)
 const haze=(random()-.5)*.2
 return [r*cos(q)+haze,r*sin(q)*.53-haze*.4,.54*r*sin(q)+haze,1-.85*t,size*(1.25-.45*t),0,.014,0,q*4]
}
return <Stack gap={14}>
 <PointCloud n={6400} seed={7} point={sample} colors={["#6453ff","#349af9","#49e6c2","#fcf4af","#ff846a"]} bg="#080e1d" spin={7} period={5} zoom={scale/100} tilt={mode===2?13:-12} playing={moving} ratio={1.92} label={en?"A rotating cloud of points":"旋转的三维点云"}/>
 <Row justify="between">
  <Tabs label={en?"Form":"形态"} options={(en?["Bloom","Trefoil","Galaxy"]:["绽放","三叶结","银河"]).map((label,value)=>({label,value}))} value={mode} onChange={select}/>
  <Button onClick={()=>play(v=>!v)}><Icon name={moving?"Pause":"Play"}/>{moving?(en?"Pause":"暂停"):(en?"Play":"播放")}</Button>
 </Row>
 <Slider label={en?"Zoom":"缩放"} min={60} max={140} step={5} value={scale} unit="%" onChange={zoom}/>
</Stack>
```

Each point has a position, color and size. The renderer interpolates between positions, so switching forms needs no extra model response.
