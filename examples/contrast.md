Test a **foreground and background pair** before using it in an interface. Try a preset, edit the swatches, or ask for the more legible of black and white.

```openblocks
const en=!locale.startsWith("zh")
const [ink,text]=useValue("ink","#faf6ee")
const [paper,bg]=useValue("paper","#375245")
const [size,resize]=useValue("size",24)
const presets=[["#faf6ee","#375245"],["#82383e","#ffd7bc"],["#fdfbff","#514bc4"],["#aaaab5","#f9f9fb"]]
function luminance(hex){
 const channels=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4)
 return .2126*channels[0]+.7152*channels[1]+.0722*channels[2]
}
const a=luminance(ink),b=luminance(paper)
const ratio=(Math.max(a,b)+.05)/(Math.min(a,b)+.05)
const large=size>=24,threshold=large?3:4.5
const sample=(fg,back)=>{text(fg);bg(back)}
return <Stack gap={15}>
 <div style={{backgroundColor:paper,color:ink,padding:"clamp(22px,6cqw,44px)",borderRadius:17}}>
  <div style={{letterSpacing:"0.17em",fontSize:12,fontWeight:600}}>STUDIO　/　07</div>
  <div style={{fontSize:size,fontWeight:400,margin:"27px 0 22px",lineHeight:1.3}}>{en?"A quieter kind of morning.":"留一点时间，听清早的风。"}</div>
  <div style={{fontSize:13}}>{ink.toUpperCase()}　/　{paper.toUpperCase()}</div>
 </div>
 <Row gap={10}>{presets.map(([c,d],i)=><Button key={i} aria-label={(en?["Pine","Clay","Iris","Fog"]:["松针","陶土","鸢尾","雾灰"])[i]} style={{backgroundColor:d,color:c,borderRadius:10,minWidth:48,height:42,fontSize:18}} onClick={()=>sample(c,d)}>Aa</Button>)}
 <Button onClick={()=>sample(paper,ink)}>{en?"Swap":"对调"}</Button></Row>
 <Grid>
  <Input label={en?"Text":"文字颜色"} type="color" style={{height:42,padding:4}} value={ink} onChange={text}/>
  <Input label={en?"Background":"背景颜色"} type="color" style={{height:42,padding:4}} value={paper} onChange={bg}/>
 </Grid>
 <Slider label={en?"Sample text size":"示例字号"} value={size} unit="px" min={14} max={46} onChange={resize}/>
 <Row justify="between"><Metric label={en?"Contrast":"对比度"} value={(Math.floor(ratio*100)/100).toFixed(2)+" : 1"} large/>
  <Button onClick={()=>text((b+.05)/.05>1.05/(b+.05)?"#000000":"#ffffff")}>{en?"Best black or white":"黑白自动择优"}</Button></Row>
 <Row><Badge tone={ratio>=4.5?"good":"warn"}>{en?"Small text":"普通文字"} AA {ratio>=4.5?"✓":"×"}</Badge>
 <Badge tone={ratio>=3?"good":"warn"}>{en?"Large text":"大号文字"} AA {ratio>=3?"✓":"×"}</Badge></Row>
 <Text>{ratio>=threshold?(en?"The main sample meets the AA contrast threshold.":"示例主句达到了 AA 对比度要求。"):(en?"The main sample needs more contrast.":"示例主句对比度不足。")}</Text>
</Stack>
```

For regular-weight text, WCAG AA calls for 4.5 to 1 below 24 CSS pixels and 3 to 1 at larger sizes. This checks the colors of the main line, not overall accessibility.
