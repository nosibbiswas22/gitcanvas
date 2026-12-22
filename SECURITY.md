# Security policy

## Supported versions

Security fixes are made against the latest version on the repository's default branch. There are no separately maintained release branches at this time.

## Reporting a vulnerability

Please do not report security vulnerabilities in a public issue or pull request.

If private vulnerability reporting is enabled, use the repository's **Security** tab and choose **Report a vulnerability**. If that option is unavailable, contact the maintainer through GitHub to request a private reporting channel without publishing technical details.

Include the affected endpoint or file, impact, and reproduction details that can be safely shared. Do not include access tokens, private repository data, or other people's personal information.

The maintainer will review reports and coordinate a fix and disclosure. This project does not currently promise a response or resolution deadline.

## Deployment guidance

- Keep `GITHUB_TOKEN` in server-side secret settings.
- Use a token with only the access required for public GitHub API requests.
- Do not deploy credentials that can access private repositories unless you have explicitly assessed that risk.
- Keep the hosting platform and deployment configuration access-controlled.
