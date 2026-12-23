Move the slider. Both totals below follow your choice.

```openblocks
const [n,setN]=useValue("people",4)
return <Slider label="People" min={1} max={12} value={n} onChange={setN}/>
```

Allow **two slices and one drink per person**.

```openblocks
const [n]=useValue("people",4)
return <Grid><Metric label="Slices" value={2*n}/><Metric label="Drinks" value={n}/></Grid>
```
