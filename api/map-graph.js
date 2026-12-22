import {
  escapeXml,
  fetchGitHubProfile,
  formatCount,
  getAvatarDataUri,
  getLanguageColor,
  sanitizeUsername,
  sendSvg,
  sendSvgError
} from '../lib/github-data.js';

export default async function handler(req, res) {
  const username = sanitizeUsername(req.query.username);
  const isDark = req.query.mode !== 'light';
  const colors = isDark
    ? { background: '#070b13', text: '#edf2f7', muted: '#94a3b8', edge: '#344256', hub: '#111b2b' }
    : { background: '#f8fafc', text: '#0f172a', muted: '#475569', edge: '#cbd5e1', hub: '#e2e8f0' };

  try {
    const { user, repos } = await fetchGitHubProfile(username);
    const avatar = await getAvatarDataUri(req.query.avatar, user.avatar_url);
    const publicRepos = repos.filter(repo => !repo.private);
    const projects = publicRepos
      .filter(repo => !repo.fork && repo.name)
      .sort((a, b) => (b.stargazers_count || 0) - (a.stargazers_count || 0))
      .slice(0, 18);
    const maxStars = Math.max(1, ...projects.map(repo => Number(repo.stargazers_count) || 0));
    const center = { x: 440, y: 310 };
    const innerCount = Math.ceil(projects.length / 2);
    const outerCount = Math.floor(projects.length / 2);
    const nodes = projects.map((repo, index) => {
      const ring = index % 2;
      const ringCount = ring ? outerCount : innerCount;
      const ringIndex = Math.floor(index / 2);
      const angle = -Math.PI / 2 + (Math.PI * 2 * ringIndex) / ringCount + (ring ? Math.PI / ringCount : 0);
      const xRadius = ring ? 300 : 190;
      const yRadius = ring ? 185 : 112;
      const stars = Number(repo.stargazers_count) || 0;
      const starRatio = Math.log1p(stars) / Math.log1p(maxStars);
      return {
        repo,
        x: center.x + Math.cos(angle) * xRadius,
        y: center.y + Math.sin(angle) * yRadius,
        angle,
        stars,
        color: getLanguageColor(repo.language || 'Other'),
        radius: 5 + starRatio * 9,
        topics: Array.isArray(repo.topics) ? repo.topics : []
      };
    });

    const relationships = [];
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const first = nodes[i];
        const second = nodes[j];
        const sameLanguage = first.repo.language && first.repo.language === second.repo.language;
        const sharedTopics = first.topics.filter(topic => second.topics.includes(topic));
        if (sameLanguage || sharedTopics.length) {
          relationships.push({
            first,
            second,
            score: (sameLanguage ? 1 : 0) + sharedTopics.length * 2,
            color: sameLanguage ? first.color : colors.edge
          });
        }
      }
    }
    relationships.sort((a, b) => b.score - a.score);

    const radialLinks = nodes.map(node => (
      `<line x1="${center.x}" y1="${center.y}" x2="${node.x.toFixed(1)}" y2="${node.y.toFixed(1)}" stroke="${colors.edge}" stroke-opacity=".42"/>`
    )).join('');
    const relatedLinks = relationships.slice(0, 42).map(({ first, second, color }) => (
      `<path d="M${first.x.toFixed(1)},${first.y.toFixed(1)} Q${center.x},${center.y} ${second.x.toFixed(1)},${second.y.toFixed(1)}" fill="none" stroke="${color}" stroke-opacity=".42" stroke-width="1.2"/>`
    )).join('');
    const projectNodes = nodes.map(node => {
      const anchor = Math.cos(node.angle) > 0.22 ? 'start' : Math.cos(node.angle) < -0.22 ? 'end' : 'middle';
      const labelX = node.x + (anchor === 'start' ? node.radius + 8 : anchor === 'end' ? -node.radius - 8 : 0);
      const labelY = node.y + (Math.sin(node.angle) > 0.55 ? 16 : Math.sin(node.angle) < -0.55 ? -node.radius - 8 : 4);
      const displayName = node.repo.name.length > 18 ? `${node.repo.name.slice(0, 16)}...` : node.repo.name;
      return `
        <g>
          <title>${escapeXml(node.repo.name)} - ${formatCount(node.stars)} stars - ${escapeXml(node.repo.language || 'Other')}</title>
          <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${(node.radius + 4).toFixed(1)}" fill="${node.color}" opacity=".12"/>
          <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${node.radius.toFixed(1)}" fill="${colors.background}" stroke="${node.color}" stroke-width="2.5"/>
          <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="2" fill="${node.color}"/>
          <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${anchor}" fill="${colors.text}" font-family="ui-monospace,monospace" font-size="10">${escapeXml(displayName)}</text>
          <text x="${labelX.toFixed(1)}" y="${(labelY + 12).toFixed(1)}" text-anchor="${anchor}" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="8">${formatCount(node.stars)} stars</text>
        </g>
      `;
    }).join('');
    const avatarMarkup = avatar
      ? `<image href="${escapeXml(avatar)}" x="${center.x - 19}" y="${center.y - 19}" width="38" height="38" clip-path="url(#avatar)"/>`
      : `<text x="${center.x}" y="${center.y + 5}" text-anchor="middle" fill="${colors.text}" font-family="ui-monospace,monospace" font-size="18" font-weight="700">${escapeXml(username.slice(0, 1).toUpperCase())}</text>`;
    const displayName = user.name || username;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="880" height="560" viewBox="0 0 880 560" role="img" aria-label="${escapeXml(`${displayName}'s project connection map`)}">
        <style>
          @media (prefers-reduced-motion: reduce){*{animation:none!important}}
        </style>
        <defs>
          <radialGradient id="map-bg"><stop offset="0" stop-color="${colors.hub}" stop-opacity=".85"/><stop offset="1" stop-color="${colors.background}" stop-opacity="0"/></radialGradient>
          <clipPath id="avatar"><circle cx="${center.x}" cy="${center.y}" r="19"/></clipPath>
        </defs>
        <rect width="880" height="560" rx="16" fill="${colors.background}"/>
        <circle cx="${center.x}" cy="${center.y}" r="250" fill="url(#map-bg)"/>
        <text x="28" y="34" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="11" letter-spacing="2">PROJECT MAP / ${escapeXml(username.toUpperCase())}</text>
        <text x="28" y="64" fill="${colors.text}" font-family="system-ui,sans-serif" font-size="24" font-weight="700">Projects and their connections</text>
        <text x="28" y="87" fill="${colors.muted}" font-family="system-ui,sans-serif" font-size="12">Node size represents stars. Links connect projects sharing a language or topic.</text>
        ${radialLinks}
        ${relatedLinks}
        ${projectNodes}
        <circle cx="${center.x}" cy="${center.y}" r="25" fill="${colors.hub}" stroke="${colors.text}" stroke-opacity=".7" stroke-width="1.5"/>
        ${avatarMarkup}
        <text x="${center.x}" y="${center.y + 39}" text-anchor="middle" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="9">${escapeXml(username)}</text>
        <text x="28" y="540" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="10">SHOWING ${projects.length} OF ${publicRepos.filter(repo => !repo.fork).length} PUBLIC PROJECTS</text>
        <text x="852" y="540" text-anchor="end" fill="${colors.muted}" font-family="ui-monospace,monospace" font-size="10">${relationships.length} LANGUAGE / TOPIC CONNECTIONS</text>
      </svg>
    `;
    sendSvg(res, svg);
  } catch (error) {
    sendSvgError(res, error);
  }
}
