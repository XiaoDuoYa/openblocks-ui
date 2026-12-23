A filter catches **95% of spam**. Can you assume that 95% of the emails it flags really are spam? Try it with 10,000 messages.

```openblocks
const en=!locale.startsWith("zh")
const [rate,prevalence]=useValue("spam",5)
const [hit,recall]=useValue("hit",95)
const [falseRate,wrong]=useValue("fp",3)
const spam=100*rate,real=10000-spam
const good=rate*hit,bad=(100-rate)*falseRate
const total=good+bad
const pct=total?100*good/total:0
return <Stack panel gap={16}>
 <Row justify="between"><Heading>{en?"Inside the spam folder":"垃圾箱里有什么"}</Heading><Badge>10,000 {en?"emails":"封邮件"}</Badge></Row>
 <Grid>
  <Metric large label={en?"Flagged":"被拦截"} value={total}/>
  <Metric large label={en?"Actually spam":"实际是垃圾邮件"} value={total?pct.toFixed(1)+"%":"—"} tone={pct<80?"warn":"good"}/>
 </Grid>
 <div style={{display:"flex",height:19,borderRadius:9,overflow:"hidden",background:"var(--line)"}}>
  <div style={{background:"#625ce1",width:pct+"%"}}/>
  {total>0&&<div style={{backgroundColor:"#eb9452",flex:1}}/>}
 </div>
 <Row justify="between"><span><b style={{color:"#736ce8"}}>●</b> {en?"Spam":"垃圾邮件"}　{good}</span><span><b style={{color:"#e48742"}}>●</b> {en?"False alarms":"误拦截"}　{bad}</span></Row>
 <Slider label={en?"Spam in all mail":"垃圾邮件占比"} unit="%" value={rate} min={0} max={60} onChange={prevalence}/>
 <Slider label={en?"Spam detection rate":"垃圾邮件检出率"} unit="%" value={hit} min={0} max={100} onChange={recall}/>
 <Slider label={en?"False positive rate":"正常邮件误报率"} unit="%" value={falseRate} min={0} max={20} onChange={wrong}/>
 <Table columns={en?["Actual","Flagged","Delivered"]:["实际类别","已拦截","已送达"]} rows={[[en?"Spam":"垃圾邮件",good,spam-good],[en?"Genuine":"正常邮件",bad,real-bad]]}/>
 <Text>{total?(en?"Of the "+total+" flagged messages, "+bad+" are genuine. Precision is "+good+" ÷ "+total+".":"被拦下的 "+total+" 封里，有 "+bad+" 封是正常邮件。精确率为 "+good+" ÷ "+total+"。"):(en?"No messages were flagged, so precision is undefined.":"没有拦截任何邮件，精确率无定义。")}</Text>
 <Button onClick={()=>{prevalence(5);recall(95);wrong(3)}}><Icon name="RotateCcw"/>{en?"Reset":"重置"}</Button>
</Stack>
```

Detection rate starts with all spam. Precision starts with all flagged mail. The difference between those two groups is why a small false-positive rate can still matter.
