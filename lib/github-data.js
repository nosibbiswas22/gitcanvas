export function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, character => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&apos;'
  }[character]));
}

export function sanitizeUsername(value) {
  return String(value || 'nosibbiswas22').replace(/[^a-zA-Z0-9-]/g, '').slice(0, 39) || 'nosibbiswas22';
}

export async function fetchGitHubProfile(username) {
  const headers = {
    'User-Agent': 'github-solar-orbits',
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
  };
  const [userResponse, reposResponse] = await Promise.all([
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}`, { headers }),
    fetch(`https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&type=owner&sort=updated`, { headers })
  ]);
  if (!userResponse.ok || !reposResponse.ok) {
    throw new Error(`GitHub API request failed (${userResponse.status}/${reposResponse.status})`);
  }
  const [user, repos] = await Promise.all([userResponse.json(), reposResponse.json()]);
  if (!Array.isArray(repos)) throw new Error('GitHub returned an invalid repository list');
  return { user, repos };
}

export async function getAvatarDataUri(requestedAvatar, profileAvatar) {
  let avatarUrl = '';
  for (const candidate of [requestedAvatar, profileAvatar]) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === 'https:' && url.hostname === 'avatars.githubusercontent.com') {
        avatarUrl = url.toString();
        break;
      }
    } catch {
      continue;
    }
  }
  if (!avatarUrl) return '';

  const response = await fetch(avatarUrl, { headers: { 'User-Agent': 'github-solar-orbits' } });
  if (!response.ok) throw new Error(`GitHub avatar request failed (${response.status})`);
  const contentType = response.headers.get('content-type') || 'image/jpeg';
  if (!contentType.toLowerCase().startsWith('image/')) throw new Error('GitHub avatar response was not an image');
  const image = await response.arrayBuffer();
  return `data:${contentType};base64,${Buffer.from(image).toString('base64')}`;
}

const languageColors = {
  JavaScript: '#F7DF1E',
  TypeScript: '#3178C6',
  Python: '#3776AB',
  Java: '#ED8B00',
  HTML: '#E34F26',
  CSS: '#1572B6',
  SCSS: '#CD6799',
  C: '#A8B9CC',
  'C++': '#00599C',
  'C#': '#512BD4',
  Go: '#00ADD8',
  Rust: '#DEA584',
  PHP: '#777BB4',
  Ruby: '#CC342D',
  Swift: '#F05138',
  Kotlin: '#7F52FF',
  Dart: '#0175C2',
  R: '#276DC3',
  Bash: '#4EAA25',
  Shell: '#4EAA25',
  Lua: '#000080',
  Scala: '#DC322F',
  Perl: '#39457E'
};

export function getLanguageColor(language) {
  if (Object.prototype.hasOwnProperty.call(languageColors, language)) return languageColors[language];
  let hash = 0;
  for (const character of String(language)) {
    hash = (hash * 31 + character.charCodeAt(0)) >>> 0;
  }
  return `hsl(${hash % 360} 68% 58%)`;
}

export function formatCount(value) {
  const count = Number(value) || 0;
  if (count >= 1_000_000) return `${(count / 1_000_000).toFixed(1)}m`;
  if (count >= 1_000) return `${(count / 1_000).toFixed(1)}k`;
  return String(count);
}

export function sendSvg(res, svg) {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate');
  res.status(200).send(svg);
}

export function sendSvgError(res, error) {
  const message = escapeXml(error instanceof Error ? error.message : 'Unexpected error');
  res.setHeader('Content-Type', 'image/svg+xml');
  res.status(500).send(`<svg xmlns="http://www.w3.org/2000/svg" width="700" height="80"><text x="12" y="34" fill="#ef4444">${message}</text></svg>`);
}
