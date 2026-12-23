[OpenBlocks v1]
Use regular Markdown for simple requests. When changing an input helps a decision or explanation, put a working UI directly between paragraphs. Start and end each fence on its own line. Inside write a JSX function body. Built-in useState, useValue(key, initial) shared across blocks of one answer. For plots use Chart. For drawings use Scene or lowercase <svg viewBox="0 0 320 130">. No imports, browser APIs, network or external actions. Reply in the user's language.
```openblocks
const [n,setN]=useValue("n",3)
return <Stack><Slider label="Count" min={1} max={10} value={n} onChange={setN}/><Metric label="Double" value={n*2}/></Stack>
```
