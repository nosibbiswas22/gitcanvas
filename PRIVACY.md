# Privacy notice

**Last updated: 2026-12-22**

This notice describes the data handling implemented by GitHub Solar Orbits. If you deploy your own copy, you are responsible for configuring that deployment and providing any notices required for your use case.

## Data used by the endpoints

The SVG endpoints accept a GitHub username and display options in the request URL. They request GitHub profile, repository, language, star, topic, and recent commit information to generate the response. Only public repository data is rendered; private repository records returned by GitHub are excluded before SVG generation. Repository-derived statistics and maps omit forks; the solar-orbits recent public push-event feed may include activity from public forks.

The solar-orbits endpoint may request public push events and, when needed, recent commits from public repositories. The solar-orbits and map-graph endpoints may fetch a profile avatar from `avatars.githubusercontent.com` and embed it in the returned SVG. The solar-orbits visualization references programming-language icons from `skillicons.dev`; a viewer's browser may request those icons when displaying that SVG.

## Storage, logs, and caching

The application code does not use a database, analytics service, cookies, or an account system. It builds an SVG response from API data and does not persist GitHub profile or repository data in application storage.

Successful SVG responses are sent with a shared-cache lifetime of 30 minutes. The hosting platform may separately process request metadata, security events, or operational logs according to its own policies and settings. Review the policies of your hosting provider and GitHub before operating a public deployment.

## GitHub token

`GITHUB_TOKEN` is optional and is sent from the server to GitHub's API to authenticate requests. Store it only as a server-side secret. Never put it in a public URL, SVG, client-side code, or source control. Use a least-privilege token and avoid granting access to private repositories for a public deployment.

## Third-party services

This project communicates with the GitHub API. The solar-orbits SVG can also cause viewers' browsers to request icons from Skill Icons. Those services have their own privacy policies and may receive standard request information such as IP address and user-agent.

## Questions

For privacy questions about this repository, contact the maintainer through the [GitHub profile](https://github.com/nosibbiswas22). If no private contact option is available, use a minimal issue to request a private channel without disclosing sensitive details.
