Give the two hardest topics a little more time. The plan below always adds up to the minutes you have.

```openblocks
const en=!locale.startsWith("zh")
const [minutes,time]=useValue("minutes",180)
const [priority,prioritize]=useValue("priority",true)
const [subjects,choose]=useValue("subjects",31)
const [done,mark]=useValue("done",0)
const topics=["P4","M2","S1","PH2","PH3"]
const names=en?["Integration by parts","Forces and impact","Probability rules","Core concepts","Lab questions"]:["换元与分部积分","受力分析与碰撞","概率与统计公式","重点知识复盘","实验题练习"]
const ids=topics.map((_,i)=>i).filter(i=>subjects & (1<<i))
const weight=i=>priority && i<2?3:2
const sum=ids.reduce((s,i)=>s+weight(i),0)
let used=0
const plan=ids.map(i=>{
 const start=Math.round(used*minutes/sum)
 used+=weight(i)
 return {i,m:Math.round(used*minutes/sum)-start,checked:Boolean(done & (1<<i))}
})
const progress=plan.reduce((s,item)=>item.checked?s+item.m:s,0)
const min=en?" min":" 分钟"
return <Stack panel gap={18}>
 <Row wrap={false}>
  <span style={{display:"grid",placeItems:"center",width:42,height:42,flexShrink:0,borderRadius:12,background:"var(--pill)"}}><Icon name="CalendarCheck" size={23}/></span>
  <Stack gap={2} style={{flex:1}}><Heading>{en?"Study planner":"智能复习调度器"}</Heading><Caption>{en?"Evening session":"今晚的学习计划"}</Caption></Stack>
  <Badge tone="good">{en?"Live":"实时计算"}</Badge>
 </Row>
 <Divider/>
 <Grid>
  <Metric large label={en?"Available":"可用时间"} value={minutes} unit={min}/>
  <Metric large label={en?"Progress":"复习进度"} value={Math.round(progress/minutes*100)+"%"} tone="good"/>
 </Grid>
 <Stack gap={2}>
  <Slider compact label={en?"Minutes":"可用时间"} min={30} max={300} step={5} value={minutes} onChange={time}/>
  <Row justify="between"><small>{30+min}</small><small>{en?"5 hours":"5 小时"}</small></Row>
 </Stack>
 <Stack gap={7}>
  <Caption>{en?"Strategy":"调度策略"}</Caption>
  <Tabs options={[{label:en?"Weak spots first":"薄弱项优先",value:true},{label:en?"Equal time":"均衡复习",value:false}]} value={priority} onChange={prioritize}/>
 </Stack>
 <Stack gap={9}>
  <Caption>{en?"Subjects":"选择参与复习的科目"}</Caption>
  <Row gap={7}>{topics.map((topic,i)=><Chip key={topic} selected={!!(subjects & (1<<i))} onChange={()=>choose(v=>v^(1<<i))}>{topic}</Chip>)}</Row>
 </Stack>
 <Divider/>
 <Heading>{en?"Your schedule":"复习计划"}</Heading>
 {plan.length===0 && <Caption>{en?"Choose at least one subject.":"选择一个科目，开始安排时间。"}</Caption>}
 {plan.map(({i,m,checked})=><Stack gap={6} key={topics[i]}>
  <Row justify="between" wrap={false} gap={8}>
   <Checkbox checked={checked} onChange={()=>mark(v=>v^(1<<i))}>
    <b>{topics[i]}</b><Text muted style={{fontSize:13,textDecoration:checked?"line-through":"none"}}>{names[i]}</Text>
   </Checkbox>
   <b style={{flexShrink:0}}>{m+min}</b>
  </Row>
  <div style={{marginLeft:25}}><Progress value={m} max={minutes}/></div>
 </Stack>)}
 <Divider/>
 <Row justify="between">
  <Button onClick={()=>{time(180);choose(31);prioritize(true);mark(0)}}><Icon name="RotateCcw"/>{en?"Reset":"重置"}</Button>
  <Button variant="primary" disabled={!plan.length} onClick={()=>mark(v=>(v & subjects)===subjects?v & ~subjects:v|subjects)}>
   <Icon name="Check"/>{plan.length&&progress===minutes?(en?"Uncheck all":"取消全选"):(en?"Finish all":"全部完成")}
  </Button>
 </Row>
</Stack>
```

Progress counts the minutes of checked topics. Removing a subject redistributes its time.
