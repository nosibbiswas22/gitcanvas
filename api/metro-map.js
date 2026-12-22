import {
  escapeXml,
  fetchGitHubProfile,
  formatCount,
  getLanguageColor,
  sanitizeUsername,
  sendSvg,
  sendSvgError
} from '../lib/github-data.js';

export default async function handler(req, res) {
  const username = sanitizeUsername(req.query.username);
  const isDark = req.query.mode !== 'light';
  const colors = isDark
    ? { background: '#070b13', text: '#edf2f7', muted: '#94a3b8', rail: '#182333', station: '#0b111b' }
    : { background: '#f8fafc', text: '#0f172a', muted: '#475569', rail: '#e2e8f0', station: '#ffffff' };

  try {
    const { user, repos } = await fetchGitHubProfile(username);
    const groups = new Map();
    repos.filter(repo => !repo.private && !repo.fork && repo.name).forEach(repo => {
      const language = repo.language || 'Other';
      if (!groups.has(language)) groups.set(language, []);
      groups.get(language).push(repo);
    });
    const routes = Array.from(groups.entries())
      .map(([language, projects]) => ({
        language,
        projects: projects.sort((a, b) => Date.parse(b.pushed_at || 0) - Date.parse(a.pushed_at || 0)),
        color: getLanguageColor(language)
      }))
      .sort((a, b) => b.projects.length - a.projects.length)
      .slice(0, 5);
    const maxStars = Math.max(1, ...routes.flatMap(route => route.projects.map(repo => Number(repo.stargazers_count) || 0)));
    const isLight = !isDark;
    const firstY = routes.length > 1 ? 132 : 260;
    const laneSpacing = routes.length > 1 ? Math.min(75, 315 / (routes.length - 1)) : 0;
    const startX = 174;
    const endX = 850;

    const routeMarkup = routes.map((route, routeIndex) => {
      const y = firstY + routeIndex * laneSpacing;
      const stations = route.projects.slice(0, 6);
      const stationStart = startX + 40;
      const stationEnd = endX - 40;
      const stationStep = stations.length > 1 ? (stationEnd - stationStart) / (stations.length + 1) : 0;
      const stationMarkup = stations.map((repo, stationIndex) => {
        const x = stations.length > 1
          ? stationStart + (stationIndex + 1) * stationStep
          : (startX + endX) / 2;
        const stars = Number(repo.stargazers_count) || 0;
        const ratio = Math.log1p(stars) / Math.log1p(maxStars);
        const radius = 5 + ratio * 3;
        const label = repo.name.length > 15 ? `${repo.name.slice(0, 13)}...` : repo.name;
        const labelY = stationIndex % 2 === 0 ? y - 16 : y + 26;
        return `
          <g>
            <title>${escapeXml(repo.name)} - ${formatCount(stars)} stars</title>
            <circle cx="${x.toFixed(1)}" cy="${y}" r="${(radius + 4).toFixed(1)}" fill="${route.color}" opacity=".16"/>
            <circle class="station" cx="${x.toFixed(1)}" cy="${y}" r="${radius.toFixed(1)}" fill="${colors.station}" stroke="${route.color}" stroke-width="3"/>
            <text x="${x.toFixed(1)}" y="${labelY}" text-anchor="middle" fill="${colors.text}" font-family="system-ui,sans-serif" font-size="11" font-weight="600">${escapeXml(label)}</text>
          </g>
        `;
      }).join('');
      const trainDuration = 24 + routeIndex * 4;
      return `
        <g>
          <path d="M${startX},${y} H${endX}" fill="none" stroke="${colors.rail}" stroke-width="12" stroke-linecap="round"/>
          <path class="route" d="M${startX},${y} H${endX}" fill="none" stroke="${route.color}" stroke-opacity=".9" stroke-width="5" stroke-linecap="round"/>
          <rect x="18" y="${y - 14}" width="140" height="28" rx="14" fill="${route.color}" opacity=".16" stroke="${route.color}" stroke-width="1"/>
          <circle cx="32" cy="${y}" r="4" fill="${route.color}"/>
          <text x="43" y="${y + 4}" fill="${colors.text}" font-family="ui-monospace,monospace" font-size="10" font-weight="700">${escapeXml(route.language.toUpperCase())}</text>
          <text x="150" y="${y + 4}" text-anchor="end" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="9">${route.projects.length}</text>
          ${stationMarkup}
          <g class="train" opacity="0">
            <animateMotion dur="${trainDuration}s" begin="${(routeIndex * 2).toFixed(1)}s" repeatCount="indefinite" path="M${startX},${y} L${endX},${y}"/>
            <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.05;0.8;1" dur="${trainDuration}s" begin="${(routeIndex * 2).toFixed(1)}s" repeatCount="indefinite"/>
            <rect x="-9" y="-5" width="18" height="10" rx="4" fill="${colors.text}" stroke="${route.color}" stroke-width="2"/>
          </g>
        </g>
      `;
    }).join('');
    const displayName = user.name || username;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="880" height="500" viewBox="0 0 880 500" role="img" aria-label="${escapeXml(`${displayName}'s repositories as a language metro map`)}">
        <style>
          @media (prefers-reduced-motion: reduce){.train{display:none!important}}
        </style>
        <rect width="880" height="500" rx="16" fill="${colors.background}"/>
        <text x="28" y="34" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="11" letter-spacing="2">COMMIT METRO / ${escapeXml(username.toUpperCase())}</text>
        <text x="28" y="64" fill="${colors.text}" font-family="system-ui,sans-serif" font-size="24" font-weight="700">Projects, routed by language</text>
        <text x="28" y="86" fill="${colors.muted}" font-family="system-ui,sans-serif" font-size="12">Each stop is a repository; larger stops have more stars.</text>
        ${routeMarkup || `<text x="440" y="260" text-anchor="middle" fill="${colors.muted}" font-family="system-ui,sans-serif" font-size="14">No public repositories with language data found.</text>`}
        <text x="28" y="480" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="10">SHOWING ${routes.length} LANGUAGE LINES · UP TO 6 RECENT STOPS PER LINE</text>
        <text x="852" y="480" text-anchor="end" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="10">LATEST PUSHES FIRST · ${isLight ? 'LIGHT' : 'DARK'} MODE</text>
      </svg>
    `;
    sendSvg(res, svg);
  } catch (error) {
    sendSvgError(res, error);
  }
}
