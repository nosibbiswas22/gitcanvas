# Deployment

GitHub Solar Orbits uses Vercel-style Node.js API functions in the `api/` directory.

## Deploy to Vercel

1. Fork this repository.
2. Import your fork into Vercel and select the repository root as the project root.
3. Leave the build and output directory overrides unset unless your Vercel project requires otherwise. The API functions are discovered from `api/`.
4. Deploy the project.
5. Open an endpoint on your deployment, for example:

   ```text
   https://YOUR-DEPLOYMENT.vercel.app/api/solar-orbits?username=YOUR-USERNAME&mode=dark
   ```

You can use the deployed URL as an image in a GitHub profile README. See the [API reference](API.md).

## Optional GitHub token

The endpoints work without a token for public GitHub data. GitHub's unauthenticated API rate limit may be reached on a heavily used public deployment.

To configure a token:

1. Create a least-privilege token appropriate for public GitHub API requests.
2. Add it as `GITHUB_TOKEN` in your Vercel project's server-side environment-variable settings.
3. Select the environments where it should be available and redeploy.

Do not expose the token in a URL, frontend code, SVG output, or source control. Do not use a token with private-repository access for a public deployment.

## Local development

Install the [Vercel CLI](https://vercel.com/docs/cli) and run the development server from the repository root:

```sh
vercel dev
```

The endpoints are then available at `http://localhost:3000/api/...`. `GITHUB_TOKEN` is optional. If you configure it locally, keep it in an ignored environment file and never commit that file.

## Troubleshooting

- **HTTP 500 SVG:** Check that GitHub is reachable and the username is valid. Review the error text returned in the SVG.
- **Rate-limit response:** Configure a server-side `GITHUB_TOKEN` and check the deployment logs for GitHub API errors.
- **Missing avatar:** The optional avatar URL must use HTTPS and the `avatars.githubusercontent.com` host; otherwise the profile avatar is used when available.
- **No language routes:** Repositories without detected languages cannot be grouped into language lines.
