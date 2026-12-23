# Contributing

Start with a problem that shows up in a real answer. A short synthetic Markdown fixture is usually enough to explain it. Remove tokens, names, private URLs and chat transcripts. Use the [private reporting path](SECURITY.md) for security issues.

## What belongs here

- A primitive should help more than one kind of answer. Bring a small example, a narrow-layout check and a test for a meaningful state transition.
- Keep use cases in [examples](examples). A host-specific business card, keyword router or hidden model request does not belong in the renderer.
- A new site needs an explicit permission boundary, synthetic editor and assistant fixtures, and tests for disable and recovery. Avoid provider API interception.
- A protocol change needs an explanation of old-message behavior and an example of a partially received reply.

## Local checks

```sh
npm ci
npx playwright install chromium --no-shell
npm run check
npm run package
npm run test:consumer
```

On Linux, Playwright may also require system libraries. The CI job uses `npx playwright install --with-deps chromium --no-shell`. No model key or login is required. See [AGENTS.md](AGENTS.md) for generated files and boundaries.

## License

Submit only code and materials you can contribute under the [project terms](LICENSE). Identify copied or adapted work, retain its license and update [NOTICE](NOTICE) as needed. Upstream notices and original license grants must stay intact. Note the Section 2 exclusion and the downstream requirements of MITNC-1.0 before contributing.
