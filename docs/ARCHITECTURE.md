# Architecture

## Overview

The project is a small, server-rendered SVG API with no database or client-side application bundle.

```text
HTTP request
    |
    +-- /api/solar-orbits --> GitHub profile, repositories, events/commits
    |
    +-- /api/map-graph ----> shared GitHub data helper --> profile, repositories, optional avatar
    |
    +-- /api/metro-map ----> shared GitHub data helper --> profile, repositories
    |
    +--> SVG response (shared-cache lifetime: 30 minutes)
```

## Repository layout

- `api/solar-orbits.js` builds the language-orbit visualization and retrieves recent commit information.
- `api/map-graph.js` builds repository nodes and links from shared languages and topics.
- `api/metro-map.js` groups repositories into language routes.
- `lib/github-data.js` contains shared GitHub fetching, username sanitization, SVG escaping, language colors, and response helpers.
- `docs/` contains the API, architecture, and deployment guides.

## Data flow

Each request is handled by a Vercel-style serverless function. The function fetches the GitHub data it needs, excludes private repository records, escapes dynamic text for SVG, constructs the SVG string, and returns it. Repository-derived counts and maps omit forks; recent public push events in the solar-orbits endpoint can include public fork activity. The functions do not persist profile or repository data in an application database.

`GITHUB_TOKEN` is optional. When configured, it is used only in server-side GitHub API requests. Treat it as a secret and do not provide a token that can access private repositories to a public deployment.

The solar-orbits SVG references language logos from `skillicons.dev`. The solar-orbits and map-graph endpoints can fetch an allowed GitHub avatar server-side and embed it in the SVG.
