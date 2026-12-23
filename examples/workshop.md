**Start with the costs.** The room is ¥1,800 and supplies cost ¥45 per guest. Try different ticket prices for a 30-seat workshop.

```openblocks
const en=!locale.startsWith("zh")
const [price,setPrice]=useValue("price",160)
const [seats,setSeats]=useValue("seats",18)
const [promo,toggle]=useValue("promo",false)
const cost=1800+(promo?500:0)
const profit=(price-45)*seats-cost
const threshold=Math.ceil(cost/(price-45))
return <Stack panel>
 <Row justify="between"><Heading>{en?"Workshop budget":"周末工作坊预算"}</Heading><Badge tone={profit>=0?"good":"warn"}>{profit>=0?(en?"Costs covered":"已回本"):(en?"Below cost":"未回本")}</Badge></Row>
 <Grid>
  <Metric large label={en?"Net income":"预计结余"} value={(profit<0?"−":"")+"¥"+Math.abs(profit)} tone={profit>=0?"good":"bad"}/>
  <Metric large label={en?"Break-even seats":"保本人数"} value={threshold>30?(en?">30":">30"):threshold} unit={en?"seats":"人"}/>
 </Grid>
 <Slider label={en?"Ticket":"单人票价"} min={80} max={300} step={5} value={price} format={v=>"¥"+v} onChange={setPrice}/>
 <Slider label={en?"Attendees":"报名人数"} min={0} max={30} value={seats} onChange={setSeats}/>
 <Switch label={en?"Add ¥500 for promotion":"增加 500 元推广费"} checked={promo} onChange={toggle}/>
</Stack>
```

Pick a point on the line to see how many bookings cover the costs.

```openblocks
const en=!locale.startsWith("zh")
const [price]=useValue("price",160)
const [seats,setSeats]=useValue("seats",18)
const [promo]=useValue("promo",false)
const fixed=1800+(promo?500:0),each=price-45
const counts=Array.from({length:31},(_,i)=>i)
const need=Math.ceil(fixed/each)
const more=need-seats
const floor=Math.ceil(fixed/30+45)
return <Stack gap={13}>
 <Chart data={counts.map(n=>n*each-fixed)} labels={counts.map(n=>n+(en?" seats":" 人"))} value={seats} onChange={setSeats} format={x=>(x<0?"−":"")+"¥"+Math.abs(x)}/>
 <Text>{need>30?(en?"Even a full room needs a price of at least ¥"+floor+".":"满座也无法回本，单人票价至少需要 "+floor+" 元。"):more>0?(en?"Sell "+more+" more "+(more===1?"ticket":"tickets")+" to break even.":"还差 "+more+" 人回本。"):more===0?(en?"One fewer booking would put you below cost.":"刚好达到保本人数，再少一人就会亏损。"):(en?"You can lose "+(-more)+(more===-1?" booking":" bookings")+" and still cover costs.":"还可减少 "+(-more)+" 个名额而不亏损。")}</Text>
 <Caption>{en?"Sales − supplies − fixed costs":"票款 − 物料费 − 固定开支"}　¥{seats*price} − ¥{seats*45} − ¥{fixed} = ¥{seats*each-fixed}</Caption>
</Stack>
```
