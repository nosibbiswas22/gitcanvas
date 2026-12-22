# Contributing

Thank you for considering a contribution to GitHub Solar Orbits. Issues, documentation improvements, and focused code changes are welcome.

## Before you start

- Check existing issues and pull requests for related work.
- For a substantial change, open an issue first to discuss the approach.
- Keep pull requests focused and explain the user-visible effect.
- By contributing, you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Development setup

The repository contains Vercel-style API functions under `api/` and shared code under `lib/`. It currently has no package manifest, dependency installation step, or automated test suite.

For local endpoint testing, install the [Vercel CLI](https://vercel.com/docs/cli) and run:

```sh
vercel dev
```

You can test the endpoints with a local URL such as `http://localhost:3000/api/solar-orbits?username=YOUR-USERNAME`. A `GITHUB_TOKEN` is optional; do not put credentials in source files or commit `.env` files.

## Validation

Before submitting a pull request, run syntax checks on changed JavaScript files and check the diff for whitespace errors:

```sh
node --check api/solar-orbits.js
node --check api/map-graph.js
node --check api/metro-map.js
node --check lib/github-data.js
git diff --check
```

If you change SVG output or endpoint behavior, include a clear manual test description and verify that the generated SVG is valid XML.

## Code and documentation guidelines

- Follow the existing ES module style and two-space indentation.
- Keep changes minimal and preserve the existing query parameters and response format unless the change intentionally updates them.
- Escape dynamic text inserted into SVG markup.
- Do not add a dependency for functionality that can be handled by the existing platform APIs.
- Document new endpoints, parameters, environment variables, and behavior in the relevant files under `docs/`.
- Never commit tokens, private user data, or generated deployment credentials.

## Pull requests

Include the reason for the change, a concise summary, and the checks you ran. Link related issues where applicable. A maintainer may ask for changes before merging.
