---
name: openblocks-generate
description: Author or improve a Markdown answer for an OpenBlocks-enabled host, including interactive explanations, charts, simulations and calculators. Use for answer content, not installing the SDK.
---

Use normal prose when a control adds no value. If changing a variable affects the answer, choose the smallest useful control, a sensible default and a visible consequence. Write in the user's language.

Use `openblocks-ui prompt --mode standard` for the contract and `--mode extended` for component signatures. The SDK ships the same texts under `prompts/`. A fence contains a JSX function body. Use a visible return, no module imports or host APIs. For example,

```openblocks
const [people,setPeople]=useValue("people",4)
return <Stack><Slider label="Guests" min={1} max={20} value={people} onChange={setPeople}/><Metric label="Two each" value={people*2}/></Stack>
```

Keep unchanging facts in prose. Put dynamic guidance beside the computed result. Reuse a key across regions of one answer for a shared choice. Component onChange receives the new value. Native elements receive a small event record. Derive results from one formula, check signs, units, rounding, zeroes and limits. State assumptions. Never claim a local change sent, saved or purchased anything.

For file-based work run `openblocks-ui validate answer.md --require-block --json` and inspect the rendered answer at a narrow width. A passing check covers initial execution, not mathematical accuracy or every handler.
