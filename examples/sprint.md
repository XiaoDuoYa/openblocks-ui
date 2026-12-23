Which features fit before launch? Start with a **team capacity estimate**, then decide what can wait.

```openblocks
const en=!locale.startsWith("zh")
const [team,staff]=useValue("team",3)
const [days,time]=useValue("days",10)
const [focus,allocate]=useValue("focus",70)
const [scope,choose]=useValue("scope",31)
const labels=en?["Sign-in","Import","Reports","Notifications","Export"]:["登录","数据导入","报表","通知","导出"]
const tasks=[4,6,7,3,4]
const load=tasks.reduce((a,v,i)=>a+(scope&(1<<i)?v:0),0)
const capacity=team*days*focus/100
const spare=capacity-load
return <Stack panel>
 <Row justify="between"><Heading>{en?"Release scope":"本次迭代"}</Heading>
 <Badge tone={spare<0?"warn":"good"}>{spare<0?(en?"Over capacity":"超出产能"):(en?"Within capacity":"产能充足")}</Badge></Row>
 <Grid cols={3}><Metric label={en?"Demand":"需求工作量"} value={load} unit={en?"days":"人天"}/>
 <Metric label={en?"Capacity":"有效产能"} value={+capacity.toFixed(1)} unit={en?"days":"人天"}/>
 <Metric label={en?"Balance":"剩余产能"} value={(spare>0?"+":"")+(+spare.toFixed(1))} tone={spare<0?"bad":"good"}/></Grid>
 <div style={{display:"flex",background:"var(--line)",borderRadius:9,overflow:"hidden",height:14}}>
  <div style={{background:"#6d6ae9",width:100*Math.min(capacity,load)/Math.max(capacity,load)+"%"}}/>
  {spare<0&&<div style={{background:"#f39869",flex:1}}/>}
 </div>
 <Slider label={en?"Team size":"团队人数"} value={team} min={1} max={8} onChange={staff}/>
 <Slider label={en?"Workdays":"工作日"} value={days} min={3} max={20} onChange={time}/>
 <Slider label={en?"Time for this release":"本次迭代投入比例"} min={30} max={100} step={5} unit="%" value={focus} onChange={allocate}/>
 <Divider/>
 {tasks.map((v,i)=><Row key={i} justify="between">
   <Switch label={labels[i]} checked={!!(scope&(1<<i))} onChange={()=>choose(x=>x^(1<<i))}/>
   <small>{v+(en?" person-days":" 人天")}</small>
 </Row>)}
 <Text>{load===0?(en?"Choose a feature to estimate a date.":"先选一个交付项。"):spare<0?(en?"Allow "+Math.ceil(load*100/(team*focus))+" workdays or move a feature out of scope.":"需要 "+Math.ceil(load*100/(team*focus))+" 个工作日，或把部分需求移到下次。"):(en?"The selected work fits this release.":"所选需求可以放进本次迭代。")}</Text>
</Stack>
```

This assumes work can be split across people. Meetings and other projects reduce focus time. Dependencies can still shift the finish date.
