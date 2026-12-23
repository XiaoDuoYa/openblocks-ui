**Everyone pays an equal share.** Enter what each person paid up front. The transfers below settle the difference to the last cent.

```openblocks
const en=!locale.startsWith("zh")
const names=en?["Maya","Kai","Iris","Noah"]:["小满","阿凯","小雨","小林"]
const [paid,update]=useValue("paid",["528","216","120","0"])
const [n,setN]=useValue("group",4)
const edit=(i,v)=>update(a=>a.map((p,j)=>i===j?v:p))
const valid=paid.slice(0,n).every(v=>/^\d{0,7}(\.\d{0,2})?$/.test(v)&&v!==".")
const cents=paid.slice(0,n).map(x=>Math.round((+x||0)*100))
const total=cents.reduce((s,v)=>s+v,0)
const cash=x=>"¥"+(x/100).toFixed(2)
return <Stack panel>
 <Row justify="between"><Heading>{en?"Weekend trip":"周末旅行分账"}</Heading>
  <Tabs label={en?"Group size":"人数"} value={n} onChange={setN} options={[2,3,4].map(value=>({value,label:value+(en?" people":" 人")}))}/>
 </Row>
 <Grid>{paid.slice(0,n).map((v,i)=><Input key={i} label={names[i]+(en?" paid":" 已付")} value={v} onChange={x=>edit(i,x)}/>)}</Grid>
 <Divider/>
 {valid?<Grid><Metric label={en?"Total":"总花费"} value={cash(total)}/><Metric label={en?"Average":"人均约"} value={cash(Math.round(total/n))}/></Grid>:<Text tone="bad">{en?"Enter positive amounts with up to two decimal places.":"请填写非负金额，最多保留两位小数。"}</Text>}
 <Caption>{en?"The first names take any extra cents.":"如果不能整除，多出的分币按名单顺序分摊。"}</Caption>
</Stack>
```

### Who pays whom

```openblocks
const en=!locale.startsWith("zh")
const names=en?["Maya","Kai","Iris","Noah"]:["小满","阿凯","小雨","小林"]
const [paid,update]=useValue("paid",["528","216","120","0"])
const [n,setN]=useValue("group",4)
if(paid.slice(0,n).some(v=>!/^\d{0,7}(\.\d{0,2})?$/.test(v)||v==="."))return <Caption>{en?"Check the amounts above.":"请先检查上面的金额。"}</Caption>
const cents=paid.slice(0,n).map(x=>Math.round((+x||0)*100))
const total=cents.reduce((a,b)=>a+b,0)
const net=cents.map((amount,i)=>amount-Math.floor(total/n)-(i<total%n?1:0))
const moves=[]
for(let i=0;i<n;i++)for(let j=0;j<n;j++){
 const v=Math.min(-net[i],net[j])
 if(v>0){moves.push([i,j,v]);net[i]+=v;net[j]-=v}
}
return <Stack gap={12}>
 {moves.length?moves.map(([a,b,v],i)=><Stack key={i} gap={11}>
   <Row wrap={false} justify="between">
    <Row gap={8}><Avatar name={names[a]}/><b>{names[a]}</b><Icon name="ArrowRight"/>{names[b]}</Row>
    <strong style={{fontSize:18}}>¥{(v/100).toFixed(2)}</strong>
   </Row><Divider/>
 </Stack>):<Text tone="good">{en?"Everyone is even.":"已平分，不需要转账。"}</Text>}
 <Row justify="between"><Caption>{en?"Suggested transfers only.":"仅供核对，不会实际转账。"}</Caption><Button onClick={()=>{setN(4);update(["528","216","120","0"])}}><Icon name="RotateCcw"/>{en?"Reset":"重置"}</Button></Row>
</Stack>
```
