---
name: openblocks-generate
description: Author or improve a Markdown answer for an OpenBlocks-enabled host, including interactive explanations, charts, simulations and calculators. Use for answer content, not installing the SDK.
---

Use normal prose when a control adds no value. If changing a variable affects the answer, choose the smallest useful control, a sensible default and a visible consequence. Write in the user's language.

Use `openblocks-ui prompt --mode standard` for the contract and `--mode extended` for component signatures. The SDK ships the same texts under `prompts/`. A fence contains a JSX function body. Write hooks and an explicit top-level return directly in it. If you define a component, return an instance outside its declaration. Avoid imports and host APIs.

```openblocks
const [people,setPeople]=useValue("people",4)
return <Stack><Slider label="Guests" min={1} max={20} value={people} onChange={setPeople}/><Metric label="Two each" value={people*2}/></Stack>
```

Use `Stack` for sections. Put short actions in a wrapping `Row`, and comparable values in a `Grid min={118}` so the reply width determines how many fit. Use `Grid cols={2}` for a pair. A main result or chart can span the full width. In a task list, align the control, a flexible title and description, and the status within one row per task.

Keep unchanging facts in prose. Put dynamic guidance beside the computed result. Reuse a key across regions of one answer for a shared choice. Component onChange receives the new value. Native elements receive a small event record. Derive results from one formula, check signs, units, rounding, zeroes and limits. State assumptions. Never claim a local change sent, saved or purchased anything.

For file-based work run `openblocks-ui validate answer.md --require-block --json` and inspect the rendered answer in a narrow sidebar and a wide chat. Check label wrapping, alignment, calculations and handlers separately from initial execution.
