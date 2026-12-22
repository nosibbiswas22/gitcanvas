# API reference

All endpoints return an SVG image. The hosted deployment is at `https://gitcanvasbd.vercel.app`; replace it with your own host if self-hosting. The default username is `nosibbiswas22`.

## Shared behavior

| Parameter | Values | Default | Description |
| --- | --- | --- | --- |
| `username` | GitHub username | `nosibbiswas22` | Profile whose public GitHub data is visualized. |
| `mode` | `dark`, `light` | `dark` | Selects the SVG color theme. Any value other than `light` uses the dark theme. |

Successful responses have `Content-Type: image/svg+xml` and are configured with a shared-cache lifetime of 30 minutes. GitHub API failures are returned as SVG error responses with HTTP status 500. The solar-orbits endpoint can still return a visualization when the optional public events request fails; commit retrieval has a fallback.

Private repository records are excluded. Repository-derived statistics and both maps omit forks; the solar-orbits recent public push-event feed may include activity from public forks.

## `GET /api/solar-orbits`

Displays up to five languages as orbiting planets. Public, non-fork repositories with detected languages contribute to the planet and moon data. Recent public push-event commits, including commits to public forks, may appear as comets; comet count and motion vary between responses.

| Parameter | Description |
| --- | --- |
| `username` | GitHub username. |
| `mode` | `dark` or `light`. |
| `avatar` | Optional HTTPS avatar URL on `avatars.githubusercontent.com`. If omitted or invalid, the profile avatar is used when available. |

Example:

```text
https://gitcanvasbd.vercel.app/api/solar-orbits?username=YOUR-USERNAME&mode=dark
```

## `GET /api/map-graph`

Displays up to 18 public, non-fork repositories, ordered by star count. Connections represent shared programming languages or repository topics. Node size represents stars. The optional avatar is fetched server-side and embedded in the SVG.

| Parameter | Description |
| --- | --- |
| `username` | GitHub username. |
| `mode` | `dark` or `light`. |
| `avatar` | Optional HTTPS avatar URL on `avatars.githubusercontent.com`. Otherwise the profile avatar is used when available. |

Example:

```text
https://gitcanvasbd.vercel.app/api/map-graph?username=YOUR-USERNAME&mode=light
```

## `GET /api/metro-map`

Groups public, non-fork repositories into up to five language routes. Each route shows up to six repositories ordered by most recently pushed; station size represents stars. Animated train markers respect reduced-motion preferences.

| Parameter | Description |
| --- | --- |
| `username` | GitHub username. |
| `mode` | `dark` or `light`. |

Example:

```text
https://gitcanvasbd.vercel.app/api/metro-map?username=YOUR-USERNAME&mode=dark
```

## Use in Markdown

```markdown
![Language planets](https://gitcanvasbd.vercel.app/api/solar-orbits?username=YOUR-USERNAME&mode=dark)
```

For local endpoint development, see the [deployment guide](DEPLOYMENT.md).
