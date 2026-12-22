# GitHub Solar Orbits

GitHub Solar Orbits turns public GitHub activity into animated SVG visualizations. Add an endpoint image to a GitHub profile README to show language activity, project relationships, or repositories as a transit map.

## Visualizations

| Endpoint | What it shows |
| --- | --- |
| `/api/solar-orbits` | Top languages as orbiting planets, repositories as moons, and recent commits as comets. |
| `/api/map-graph` | Up to 18 repositories connected by shared languages or topics. Node size reflects stars. |
| `/api/metro-map` | Up to five language routes with repositories as stations and animated trains. |

All endpoints return SVG and support `mode=dark` (default) or `mode=light`. Private repositories are excluded. Repository-derived language counts and both maps omit forks; the solar-orbits recent activity feed may include public pushes to forks.

## Add a visualization to your profile

Deploy your own instance first (see [Deployment](docs/DEPLOYMENT.md)), then add an image URL to your GitHub profile README. Replace the host and username with your deployment and GitHub username:

```markdown
![GitHub Solar Orbits](https://YOUR-DEPLOYMENT.vercel.app/api/solar-orbits?username=YOUR-USERNAME&mode=dark)
```

Other examples:

```markdown
![Project map](https://YOUR-DEPLOYMENT.vercel.app/api/map-graph?username=YOUR-USERNAME&mode=dark)
![Language metro](https://YOUR-DEPLOYMENT.vercel.app/api/metro-map?username=YOUR-USERNAME&mode=light)
```

See the [API reference](docs/API.md) for all parameters, response details, and examples.

## Deploy your own instance

The project is structured as Vercel serverless functions. Import your fork into Vercel and deploy it with the repository root as the project root. No database or build output is required.

The APIs use GitHub's public API without a token by default. You can optionally configure a `GITHUB_TOKEN` environment variable to raise the GitHub API rate limit. Keep tokens in your deployment's secret environment-variable settings; never commit them. See [Deployment](docs/DEPLOYMENT.md) for details.

## Data and privacy

The endpoints render public GitHub profile, repository, and recent activity data. Private repository records returned by GitHub are excluded from SVG output, and the application does not store data in a database. The solar-orbits image can load programming-language icons from Skill Icons; see [Privacy](PRIVACY.md) for the data flow, external services, and deployment considerations.

## Contributing

Bug reports, documentation improvements, and focused pull requests are welcome. Read [Contributing](CONTRIBUTING.md) before opening a change. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## Project documentation

- [API reference](docs/API.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Deployment guide](docs/DEPLOYMENT.md)
- [Privacy notice](PRIVACY.md)
- [Security policy](SECURITY.md)
- [Support](SUPPORT.md)
- [Contributing guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)

## License

This project is available under the [MIT License](LICENSE).
