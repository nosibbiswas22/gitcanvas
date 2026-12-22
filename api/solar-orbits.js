function escapeXml(value) {
  return String(value).replace(/[<>&"']/g, character => ({
    '<': '&lt;',
    '>': '&gt;',
    '&': '&amp;',
    '"': '&quot;',
    "'": '&apos;'
  }[character]));
}

function getAvatarUrl(requestedAvatar, profileAvatar) {
  for (const candidate of [requestedAvatar, profileAvatar]) {
    if (!candidate) continue;
    try {
      const url = new URL(candidate);
      if (url.protocol === 'https:' && url.hostname === 'avatars.githubusercontent.com') {
        return url.toString();
      }
    } catch {
      continue;
    }
  }
  return '';
}

function getLanguageLogo(name, label) {
  const logos = {
    JavaScript: '<rect x="-12" y="-12" width="24" height="24" rx="3" fill="#f1e05a"/><text x="8" y="8" text-anchor="end" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#18181b">JS</text>',
    TypeScript: '<rect x="-12" y="-12" width="24" height="24" rx="3" fill="#3178c6"/><text x="8" y="8" text-anchor="end" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#fff">TS</text>',
    Python: '<path d="M0-12c-8 0-8 4-8 8v4h12v2h-16v5c0 4 4 5 8 5h8c4 0 5-3 5-7V-4c0-5-3-8-9-8" fill="#3572a5"/><circle cx="-4" cy="-7" r="1.2" fill="#fff"/><path d="M0 12c8 0 8-4 8-8V0H-4v-2h16v-5c0-4-4-5-8-5h-8c-4 0-5 3-5 7v9c0 5 3 8 9 8" fill="#ffd43b"/><circle cx="4" cy="7" r="1.2" fill="#fff"/>',
    Java: '<path d="M-5-10c5 3-5 4 1 7M1-12c5 4-5 5 1 8M-10 0h19l-2 8H-7zM-12 11c6 3 18 3 24 0" fill="none" stroke="#f89820" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    HTML: '<path d="M-11-12h22l-2 21-9 4-9-4z" fill="#e34c26"/><text y="7" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#fff">5</text>',
    CSS: '<path d="M-11-12h22l-2 21-9 4-9-4z" fill="#563d7c"/><text y="7" text-anchor="middle" font-family="Arial,sans-serif" font-size="15" font-weight="700" fill="#fff">3</text>',
    SCSS: '<path d="M-11-12h22l-2 21-9 4-9-4z" fill="#c6538c"/><text y="7" text-anchor="middle" font-family="Arial,sans-serif" font-size="13" font-weight="700" fill="#fff">S</text>',
    'C++': '<text y="6" text-anchor="middle" font-family="Arial,sans-serif" font-size="21" font-weight="700" fill="#fff">C<tspan font-size="10">++</tspan></text>',
    C: '<circle r="11" fill="none" stroke="#fff" stroke-width="3"/><text y="7" text-anchor="middle" font-family="Arial,sans-serif" font-size="18" font-weight="700" fill="#fff">C</text>',
    Go: '<text y="7" text-anchor="middle" font-family="Arial,sans-serif" font-size="16" font-weight="700" fill="#fff">Go</text>',
    Rust: '<path d="M0-12 11-6 11 6 0 12-11 6-11-6z" fill="#fff"/><text y="5" text-anchor="middle" font-family="Arial,sans-serif" font-size="11" font-weight="700" fill="#8b4513">R</text>'
  };
  return logos[name] || `<text y="5" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#fff">${escapeXml(label)}</text>`;
}

export default async function handler(req, res) {
  const { username = 'nosibbiswas22', mode = 'dark', avatar } = req.query;
  const safeUsername = String(username).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 39) || 'nosibbiswas22';
  const headers = {
    'User-Agent': 'solar-orbits-svg',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
  };

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}/repos?per_page=100&type=owner`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}/events/public?per_page=30`, { headers })
    ]);

    if (!userRes.ok || !reposRes.ok || !eventsRes.ok) {
      throw new Error(`GitHub API request failed (${userRes.status}/${reposRes.status}/${eventsRes.status})`);
    }

    const [userData, repos, events] = await Promise.all([
      userRes.json(),
      reposRes.json(),
      eventsRes.json()
    ]);
    const safeAvatarUrl = getAvatarUrl(avatar, userData.avatar_url);

    let avatarImage = '';
    if (safeAvatarUrl) {
      const avatarRes = await fetch(safeAvatarUrl, { headers: { 'User-Agent': 'solar-orbits-svg' } });
      if (!avatarRes.ok) throw new Error(`GitHub avatar request failed (${avatarRes.status})`);
      const avatarBuffer = await avatarRes.arrayBuffer();
      const contentType = avatarRes.headers.get('content-type') || 'image/jpeg';
      avatarImage = `data:${contentType};base64,${Buffer.from(avatarBuffer).toString('base64')}`;
    }

    const langMap = {};
    let totalCount = 0;
    if (Array.isArray(repos)) {
      repos.forEach(repo => {
        if (!repo.fork && repo.language) {
          langMap[repo.language] = (langMap[repo.language] || 0) + 1;
          totalCount++;
        }
      });
    }

    const langColors = {
      JavaScript: '#f1e05a',
      HTML: '#e34c26',
      CSS: '#ab8fc7',
      SCSS: '#c6538c',
      Java: '#b07219',
      C: '#555555',
      'C++': '#f34b7d',
      Python: '#3572A5',
      TypeScript: '#3178c6'
    };
    const langLabels = {
      JavaScript: 'JS',
      TypeScript: 'TS',
      Java: 'J',
      Python: 'Py',
      HTML: '5',
      CSS: '3'
    };
    const topLangs = Object.entries(langMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / (totalCount || 1)) * 100),
        color: langColors[name] || '#38bdf8',
        label: langLabels[name] || name.slice(0, 2)
      }));

    const recentRepos = [];
    if (Array.isArray(events)) {
      for (const event of events) {
        if (event.type === 'PushEvent' && event.repo?.name) {
          const shortName = event.repo.name.split('/')[1] || event.repo.name;
          if (!recentRepos.includes(shortName)) recentRepos.push(shortName);
          if (recentRepos.length === 6) break;
        }
      }
    }

    let randomSeed = Array.from(safeUsername).reduce((seed, character) => (
      Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0
    ), 2166136261) || 1;
    const random = () => {
      randomSeed ^= randomSeed << 13;
      randomSeed ^= randomSeed >>> 17;
      randomSeed ^= randomSeed << 5;
      return (randomSeed >>> 0) / 4294967296;
    };
    const stars = Array.from({ length: 140 }, () => {
      const x = random() * 880;
      const y = random() * 520;
      const radius = 0.35 + random() * 1.05;
      const opacity = 0.25 + random() * 0.5;
      return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#fff" opacity="${opacity.toFixed(2)}"/>`;
    }).join('');

    const cx = 440;
    const cy = 270;
    const orbitEllipses = [];
    const orbitsAndPlanets = topLangs.map((lang, index) => {
      const rx = 130 + index * 50;
      const ry = 65 + index * 25;
      const duration = (18 + index * 13.7).toFixed(1);
      const begin = (-index * 18.1).toFixed(1);
      const orbitId = `orbit-${index}`;
      const planetRadius = Math.max(14.5, 20.5 - index * 1.5);
      const moonCount = Math.min(lang.count, 2);
      const moons = Array.from({ length: moonCount }, (_, moonIndex) => `
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${4 + moonIndex * 2}s" repeatCount="indefinite"/>
          <circle cx="${planetRadius + 9 + moonIndex * 7}" cy="0" r="2.6" fill="#d8dee9"/>
        </g>
      `).join('');
      const label = `${escapeXml(lang.name)} ${lang.pct}%`;

      orbitEllipses.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-dasharray="3 6"/>`);
      return `
        <path id="${orbitId}" d="M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0" fill="none"/>
        <g>
          <g>
            <circle r="${planetRadius}" fill="${lang.color}"/>
            <circle r="${planetRadius}" fill="url(#shade)"/>
            <g aria-label="${escapeXml(lang.name)} logo">${getLanguageLogo(lang.name, lang.label)}</g>
            ${moons}
            <text y="${planetRadius + 17}" font-family="ui-monospace,monospace" font-size="11" fill="#e6edf3" text-anchor="middle">${label}</text>
          </g>
          <animateMotion dur="${duration}s" begin="${begin}s" repeatCount="indefinite">
            <mpath href="#${orbitId}" xlink:href="#${orbitId}"/>
          </animateMotion>
        </g>
      `;
    }).join('');

    const comets = recentRepos.map((repoName, index) => {
      const launchY = 70 + ((index * 79 + 37) % 360);
      const arrivalY = 70 + ((index * 113 + 91) % 360);
      const duration = 13 + index * 1.7;
      const delay = index * 2.4;
      return `
      <g class="comet" style="animation-delay:${delay}s;animation-duration:${duration}s">
        <line x1="0" y1="0" x2="-90" y2="-24" stroke="#fff" stroke-opacity=".6" stroke-width="2"/>
        <circle r="3.5" fill="#fff"/>
        <text x="8" y="-6" font-family="ui-monospace,monospace" font-size="11" fill="#fff" opacity=".85">${escapeXml(repoName)}</text>
        <animateMotion dur="${duration}s" begin="${delay}s" repeatCount="indefinite" path="M-60,${launchY} L1000,${arrivalY}"/>
      </g>
    `;
    }).join('');

    const isDark = mode !== 'light';
    const bg = isDark ? '#05070f' : '#f8fafc';
    const text = isDark ? '#e6edf3' : '#0f172a';
    const muted = isDark ? '#94a3b8' : '#475569';
    const avatarMarkup = avatarImage
      ? `<image href="${avatarImage}" x="${cx - 34}" y="${cy - 34}" width="68" height="68" clip-path="url(#face)"/>`
      : `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="24" font-weight="700" fill="#3f2a00">${escapeXml(safeUsername.slice(0, 1).toUpperCase())}</text>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="880" height="520" viewBox="0 0 880 520" role="img" aria-label="${escapeXml(`${safeUsername}'s top languages as planets`)}">
        <style>
          .pulse{animation:pulse 4s ease-in-out infinite}
          .comet{opacity:0;animation:comet-fade 12s linear infinite}
          @keyframes pulse{50%{transform:scale(1.12)}}
          @keyframes comet-fade{0%,100%{opacity:0}5%,60%{opacity:1}70%{opacity:0}}
          @media (prefers-reduced-motion: reduce){*{animation:none!important}}
        </style>
        <defs>
          <clipPath id="space"><rect width="880" height="520" rx="16"/></clipPath>
          <clipPath id="face"><circle cx="${cx}" cy="${cy}" r="34"/></clipPath>
          <radialGradient id="sunglow"><stop offset="0" stop-color="#ffd36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
          <radialGradient id="shade" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
        </defs>
        <g clip-path="url(#space)">
          <rect width="880" height="520" fill="${bg}"/>
          ${stars}
          <text x="28" y="39" fill="${text}" font-family="ui-monospace,monospace" font-size="12" letter-spacing="1.5">LANGUAGE ORBITAL SURVEY <tspan fill="${muted}">@${escapeXml(safeUsername.toUpperCase())}</tspan></text>
          <text x="852" y="39" fill="${muted}" font-family="ui-monospace,monospace" font-size="10" text-anchor="end">CATALOGUED REPOSITORIES: ${totalCount}</text>
          ${orbitEllipses.join('')}
          ${orbitsAndPlanets}
          <circle cx="${cx}" cy="${cy}" r="90" fill="url(#sunglow)" class="pulse" style="transform-origin:${cx}px ${cy}px"/>
          <circle cx="${cx}" cy="${cy}" r="38" fill="#ffd36b"/>
          ${avatarMarkup}
          ${comets}
          <text x="28" y="493" fill="${muted}" font-family="ui-monospace,monospace" font-size="10">DATA: PUBLIC GITHUB REPOSITORIES + PUSH EVENTS</text>
          <text x="852" y="493" fill="${muted}" font-family="ui-monospace,monospace" font-size="10" text-anchor="end">PLANETS: LANGUAGES  ·  MOONS: REPOSITORIES  ·  COMETS: RECENT PUSHES</text>
        </g>
      </svg>
    `;

    res.setHeader('Content-Type', 'image/svg+xml');
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate');
    res.status(200).send(svg);
  } catch (err) {
    const message = escapeXml(err instanceof Error ? err.message : 'Unexpected error');
    res.setHeader('Content-Type', 'image/svg+xml');
    res.status(500).send(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="80"><text x="10" y="30" fill="red">Error: ${message}</text></svg>`);
  }
}
