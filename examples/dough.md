For pizza, hydration is the **weight of water divided by the weight of flour**. Change the yield without changing those proportions.

```openblocks
const en=!locale.startsWith("zh")
const [n,count]=useState(4)
const [mass,weight]=useState(250)
const [water,hydrate]=useState(65)
const [ready,check]=useState(0)
const total=n*mass,f=total/(1+water/100+.025+.002)
const salt=Math.round(f*.025*10),yeast=Math.round(f*.002*10),flour=Math.round(f*10)
const amounts=[flour,10*total-flour-salt-yeast,salt,yeast]
const colors=["#dfac6a","#61afd1","#8695af","#bc8156"]
const labels=en?["Flour","Water","Salt","Instant yeast"]:["面粉","水","盐","速发干酵母"]
function change(set){return value=>{set(value);check(0)}}
return <Stack panel gap={16}>
 <Row justify="between"><Metric label={en?"Total dough":"面团总重"} value={total} unit="g" large/>
 <Badge>{n+" × "+mass+" g"}</Badge></Row>
 <div style={{display:"flex",height:16,borderRadius:10,overflow:"hidden"}}>
  {amounts.map((x,i)=><div key={i} style={{background:colors[i],flexGrow:x}}/>)}
 </div>
 <Slider label={en?"Pizzas":"披萨份数"} value={n} min={1} max={12} onChange={change(count)}/>
 <Slider label={en?"Each dough ball":"每份重量"} value={mass} min={150} max={400} step={10} unit="g" onChange={change(weight)}/>
 <Slider label={en?"Hydration":"含水率"} value={water} min={55} max={80} unit="%" onChange={change(hydrate)}/>
 <Divider/>
 <Row justify="between"><Heading>{en?"Weigh the ingredients":"称量清单"}</Heading><Badge tone={ready===15?"good":undefined}>{amounts.filter((_,i)=>ready&(1<<i)).length} / 4</Badge></Row>
 {amounts.map((v,i)=><Row key={i} justify="between">
   <Checkbox checked={!!(ready&(1<<i))} onChange={()=>check(x=>x^(1<<i))}>
     <span style={{display:"inline-block",backgroundColor:colors[i],width:9,height:9,borderRadius:10}}/>{labels[i]}
   </Checkbox>
   <strong style={{fontVariantNumeric:"tabular-nums",textDecoration:ready&(1<<i)?"line-through":"none"}}>{(v/10).toFixed(1)} g</strong>
 </Row>)}
 {ready===15&&<Text tone="good">{en?"Everything is weighed.":"全部称量完成。"}</Text>}
</Stack>
```

This example uses salt at 2.5% and instant yeast at 0.2% of flour weight. Changing the batch resets the checklist.
