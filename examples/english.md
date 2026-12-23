Try **five short sentences** from everyday conversations. You can practice just the ones you miss at the end.

```openblocks
const en=!locale.startsWith("zh")
const cards=[
 ["Could you ___ the meeting until Friday?",["put off","put out","put on"],0,"Put off means postpone.","put off 表示推迟，会议改到周五。"],
 ["I ___ an old friend on the train yesterday.",["ran out of","ran into","ran over"],1,"Run into someone means meet by chance.","run into someone 表示偶遇某人。"],
 ["Please ___ this form before your appointment.",["turn down","get over","fill in"],2,"Fill in means complete a form.","fill in a form 表示填写表格。"],
 ["Can you ___ my plants while I’m away?",["look after","look up","look for"],0,"Look after means take care of.","look after 表示照顾，这里是帮忙照料植物。"],
 ["We’ve ___ milk. Could you buy some?",["taken off","run out of","put up with"],1,"Run out of means have none left.","run out of 表示用完，牛奶已经喝光了。"]
]
const [queue,start]=useState([0,1,2,3,4])
const [answers,save]=useState([])
const [at,go]=useState(0)
const card=cards[queue[at]]
const picked=answers[at]
const missed=queue.slice(0,answers.length).filter((q,i)=>answers[i]!==cards[q][2])
const score=answers.length-missed.length
const again=items=>{start(items);save([]);go(0)}
return <Stack panel gap={18}>
 <Row justify="between"><Heading>{en?"Phrasal verbs":"短语动词练习"}</Heading>
 <Badge>{en?"Correct ":"答对 "}{score} / {queue.length}</Badge></Row>
 <Progress value={answers.length} max={queue.length}/>
 {!card?<Stack>
   <Metric large label={en?"Your score":"本轮正确率"} value={Math.round(100*score/queue.length)+"%"} tone={missed.length?"warn":"good"}/>
   <Text>{missed.length?(en?"Review the ones you missed.":"可以只重练答错的题目。"):(en?"All correct. Nicely done!":"全部答对！")}</Text>
   <Row>{missed.length>0&&<Button variant="primary" onClick={()=>again(missed)}>{en?"Retry missed":"重练错题"} · {missed.length}</Button>}
    <Button onClick={()=>again([0,1,2,3,4])}>{en?"Start over":"全部重练"}</Button></Row>
 </Stack>:<Stack gap={14}>
   <Caption>{en?"Question ":"第 "}{at+1} / {queue.length}{en?"":" 题"}</Caption>
   <div style={{fontSize:21,fontWeight:550,lineHeight:1.5}}>{card[0]}</div>
   {card[1].map((v,i)=><Button key={at+"-"+i} selected={picked===i} style={{width:"100%",justifyContent:"space-between",padding:"12px 15px",borderColor:picked!==undefined&&i===card[2]?"var(--good)":picked===i?"var(--bad)":"var(--line)"}} onClick={()=>{if(picked===undefined)save(a=>[...a,i])}}>
    <span>{String.fromCharCode(65+i)}　{v}</span>
    {picked!==undefined&&i===card[2]?<Text tone="good">✓</Text>:picked===i?<Text tone="bad">×</Text>:null}
   </Button>)}
   {picked!==undefined&&<Text tone={picked===card[2]?"good":"bad"}>{picked===card[2]?(en?"Correct. ":"答对了。"):(en?"Try “"+card[1][card[2]]+"”. ":"正确选项是 "+card[1][card[2]]+"。")}{card[en?3:4]}</Text>}
   <Button variant="primary" disabled={picked===undefined} onClick={()=>go(at+1)}>{at+1===queue.length?(en?"See results":"查看结果"):(en?"Next":"下一题")}<Icon name="ArrowRight"/></Button>
 </Stack>}
</Stack>
```
