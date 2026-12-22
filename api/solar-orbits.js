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

const languageMetadata = {
  JavaScript: { icon: 'js', color: '#F7DF1E', label: 'JS' },
  TypeScript: { icon: 'ts', color: '#3178C6', label: 'TS' },
  Python: { icon: 'py', color: '#3776AB', label: 'Py' },
  Java: { icon: 'java', color: '#ED8B00', label: 'J' },
  HTML: { icon: 'html', color: '#E34F26', label: '5' },
  CSS: { icon: 'css', color: '#1572B6', label: '3' },
  SCSS: { icon: 'scss', color: '#CD6799', label: 'S' },
  C: { icon: 'c', color: '#A8B9CC', label: 'C' },
  'C++': { icon: 'cpp', color: '#00599C', label: 'C++' },
  'C#': { icon: 'cs', color: '#512BD4', label: 'C#' },
  Go: { icon: 'go', color: '#00ADD8', label: 'Go' },
  Rust: { icon: 'rust', color: '#DEA584', label: 'Rs' },
  PHP: { icon: 'php', color: '#777BB4', label: 'PHP' },
  Ruby: { icon: 'ruby', color: '#CC342D', label: 'Rb' },
  Swift: { icon: 'swift', color: '#F05138', label: 'Sw' },
  Kotlin: { icon: 'kotlin', color: '#7F52FF', label: 'Kt' },
  Dart: { icon: 'dart', color: '#0175C2', label: 'Dart' },
  R: { icon: 'r', color: '#276DC3', label: 'R' },
  Bash: { icon: 'bash', color: '#4EAA25', label: 'Sh' },
  Shell: { icon: 'bash', color: '#4EAA25', label: 'Sh' },
  Lua: { icon: 'lua', color: '#000080', label: 'Lua' },
  Scala: { icon: 'scala', color: '#DC322F', label: 'Sc' },
  Perl: { icon: 'perl', color: '#39457E', label: 'Pl' }
};

function getLanguageLogo(name, label, isDark) {
  const language = languageMetadata[name];
  if (!language) {
    return `<text y="5" text-anchor="middle" font-family="ui-monospace,monospace" font-size="12" font-weight="700" fill="#fff">${escapeXml(label)}</text>`;
  }
  const theme = isDark ? 'dark' : 'light';
  return `<image href="${escapeXml(`https://skillicons.dev/icons?i=${language.icon}&theme=${theme}`)}" x="-12" y="-12" width="24" height="24" preserveAspectRatio="xMidYMid meet"/>`;
}

export default async function handler(req, res) {
  const { username = 'nosibbiswas22', mode = 'dark', avatar } = req.query;
  const safeUsername = String(username).replace(/[^a-zA-Z0-9-]/g, '').slice(0, 39) || 'nosibbiswas22';
  const headers = {
    'User-Agent': 'gitcanvas-svg',
    ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {})
  };

  try {
    const [userRes, reposRes, eventsRes] = await Promise.all([
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}/repos?per_page=100&type=owner`, { headers }),
      fetch(`https://api.github.com/users/${encodeURIComponent(safeUsername)}/events/public?per_page=30`, { headers })
    ]);

    if (!userRes.ok || !reposRes.ok) {
      throw new Error(`GitHub API request failed (${userRes.status}/${reposRes.status})`);
    }

    const [userData, repos, events] = await Promise.all([
      userRes.json(),
      reposRes.json(),
      eventsRes.ok ? eventsRes.json() : Promise.resolve([])
    ]);
    const safeAvatarUrl = getAvatarUrl(avatar, userData.avatar_url);
    const publicRepos = Array.isArray(repos) ? repos.filter(repo => !repo.private) : [];

    let avatarImage = '';
    if (safeAvatarUrl) {
      const avatarRes = await fetch(safeAvatarUrl, { headers: { 'User-Agent': 'gitcanvas-svg' } });
      if (!avatarRes.ok) throw new Error(`GitHub avatar request failed (${avatarRes.status})`);
      const avatarBuffer = await avatarRes.arrayBuffer();
      const contentType = avatarRes.headers.get('content-type') || 'image/jpeg';
      avatarImage = `data:${contentType};base64,${Buffer.from(avatarBuffer).toString('base64')}`;
    }

    const langMap = {};
    const repositoriesByLanguage = {};
    const repositorySizes = new Map();
    let totalCount = 0;
    if (publicRepos.length) {
      publicRepos.forEach(repo => {
        const repoName = String(repo.name || '');
        const repoSize = Number.isFinite(repo.size) ? Math.max(0, repo.size) : 0;
        if (repoName) repositorySizes.set(repoName.toLowerCase(), repoSize);
        if (!repo.fork && repo.language) {
          langMap[repo.language] = (langMap[repo.language] || 0) + 1;
          if (!repositoriesByLanguage[repo.language]) repositoriesByLanguage[repo.language] = [];
          repositoriesByLanguage[repo.language].push({ name: repoName, size: repoSize });
          totalCount++;
        }
      });
    }
    const largestRepoSize = Math.max(0, ...repositorySizes.values());
    const getSizeRatio = size => {
      if (!Number.isFinite(size) || largestRepoSize === 0) return 0.5;
      return Math.log1p(Math.max(0, size)) / Math.log1p(largestRepoSize);
    };

    const isDark = mode !== 'light';
    const muted = isDark ? '#94a3b8' : '#475569';
    const topLangs = Object.entries(langMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({
        name,
        count,
        pct: Math.round((count / (totalCount || 1)) * 100),
        color: languageMetadata[name]?.color || '#38bdf8',
        label: languageMetadata[name]?.label || name.slice(0, 2),
        repositories: repositoriesByLanguage[name] || []
      }));

    const recentCommits = [];
    const seenCommits = new Set();
    const commitFetchErrors = eventsRes.ok ? [] : [eventsRes.status];
    if (Array.isArray(events)) {
      for (const event of events) {
        if (event.type !== 'PushEvent' || !event.repo?.name || !Array.isArray(event.payload?.commits)) continue;
        const repoName = event.repo.name.split('/')[1] || event.repo.name;
        for (const commit of [...event.payload.commits].reverse()) {
          const message = String(commit.message || '').split(/\r?\n/, 1)[0].trim();
          if (!message) continue;
          const sha = String(commit.sha || '');
          const identity = sha || `${repoName}:${message}`;
          if (seenCommits.has(identity)) continue;
          seenCommits.add(identity);
          recentCommits.push({ repoName, message, sha: sha.slice(0, 7) });
          if (recentCommits.length === 30) break;
        }
        if (recentCommits.length === 30) break;
      }
    }
    if (recentCommits.length < 3 && publicRepos.length) {
      const recentRepos = publicRepos
        .filter(repo => !repo.fork && repo.name && repo.pushed_at)
        .sort((a, b) => Date.parse(b.pushed_at) - Date.parse(a.pushed_at))
        .slice(0, 3);
      const commitResults = await Promise.all(recentRepos.map(async repo => {
        const response = await fetch(
          `https://api.github.com/repos/${encodeURIComponent(safeUsername)}/${encodeURIComponent(repo.name)}/commits?author=${encodeURIComponent(safeUsername)}&per_page=1`,
          { headers }
        );
        if (!response.ok) return { status: response.status, repoName: repo.name, commits: [] };
        const commits = await response.json();
        return { status: 0, repoName: repo.name, commits: Array.isArray(commits) ? commits : [] };
      }));
      commitResults.forEach(result => {
        if (result.status) commitFetchErrors.push(result.status);
        for (const commit of result.commits) {
          const message = String(commit.commit?.message || '').split(/\r?\n/, 1)[0].trim();
          if (!message) continue;
          const sha = String(commit.sha || '');
          const identity = sha || `${result.repoName}:${message}`;
          if (seenCommits.has(identity)) continue;
          seenCommits.add(identity);
          recentCommits.push({ repoName: result.repoName, message, sha: sha.slice(0, 7) });
        }
      });
    }
    const commitStatus = recentCommits.length
      ? ''
      : commitFetchErrors.length
        ? `RECENT COMMITS UNAVAILABLE (GITHUB API ${Array.from(new Set(commitFetchErrors)).join(', ')})`
        : 'NO RECENT COMMITS FOUND';
    const minComets = Math.min(3, recentCommits.length);
    const maxComets = Math.min(8, recentCommits.length);
    const cometCount = minComets + Math.floor(Math.random() * (maxComets - minComets + 1));

    let randomSeed = Array.from(safeUsername).reduce((seed, character) => (
      Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0
    ), 2166136261) || 1;
    const random = () => {
      randomSeed ^= randomSeed << 13;
      randomSeed ^= randomSeed >>> 17;
      randomSeed ^= randomSeed << 5;
      return (randomSeed >>> 0) / 4294967296;
    };
    const stars = Array.from({ length: 140 }, (_, index) => {
      const x = random() * 880;
      const y = random() * 520;
      const radius = 0.35 + random() * 1.05;
      const opacity = 0.25 + random() * 0.5;
      const baseOpacity = opacity.toFixed(2);
      if (index % 22 !== 0) {
        return `<circle class="star" cx="${x}" cy="${y}" r="${radius}" fill="#fff" opacity="${baseOpacity}"/>`;
      }
      const twinkleDuration = 16 + random() * 12;
      const twinkleDelay = random() * twinkleDuration;
      const flareRadius = radius * 8 + 3;
      const animationTiming = `keyTimes="0;0.015;0.04;1" dur="${twinkleDuration.toFixed(1)}s" begin="${twinkleDelay.toFixed(1)}s" repeatCount="indefinite"`;
      return `<circle class="star-flare" cx="${x}" cy="${y}" r="${flareRadius.toFixed(2)}" fill="url(#star-glow)" opacity="0"><animate attributeName="opacity" values="0;1;0;0" ${animationTiming}/></circle><circle class="star" cx="${x}" cy="${y}" r="${radius}" fill="#fff" opacity="${baseOpacity}"><animate attributeName="opacity" values="${baseOpacity};1;${baseOpacity};${baseOpacity}" ${animationTiming}/><animate attributeName="r" values="${radius};${(radius * 2.8).toFixed(2)};${radius};${radius}" ${animationTiming}/></circle>`;
    }).join('');

    const cx = 440;
    const cy = 270;
    const orbitEllipses = [];
    const orbitsAndPlanets = topLangs.map((lang, index) => {
      const rx = 130 + index * 50;
      const ry = 65 + index * 25;
      const duration = (22 + index * 16).toFixed(1);
      const begin = (-index * 18.1).toFixed(1);
      const orbitId = `orbit-${index}`;
      const planetRadius = Math.max(14.5, 20.5 - index * 1.5);
      const moonCount = lang.count;
      const moons = moonCount > 4
        ? (() => {
          const beltRadius = planetRadius + 10;
          const beltRy = beltRadius * 0.55;
          const majorMoons = new Set([0, Math.floor(moonCount / 3), Math.floor((moonCount * 2) / 3)]);
          const asteroidCount = Math.min(64, Math.max(18, moonCount * 2));
          const asteroids = Array.from({ length: asteroidCount }, (_, asteroidIndex) => {
            const seed = (asteroidIndex + 1) * 12.9898 + (index + 1) * 78.233;
            const sample = offset => {
              const value = Math.sin(seed + offset) * 43758.5453;
              return value - Math.floor(value);
            };
            const angle = sample(0) * Math.PI * 2;
            const radiusOffset = (sample(1) - 0.5) * 6;
            const x = Math.cos(angle) * (beltRadius + radiusOffset);
            const y = Math.sin(angle) * (beltRy + radiusOffset * 0.5);
            const radius = 0.35 + sample(2) * 0.75;
            const opacity = 0.25 + sample(3) * 0.35;
            return `<circle class="asteroid" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${radius.toFixed(2)}" fill="${lang.color}" opacity="${opacity.toFixed(2)}"/>`;
          }).join('');
          const beltMoons = Array.from({ length: moonCount }, (_, moonIndex) => {
            const angle = moonIndex * 2.399963229728653;
            const radiusOffset = (moonIndex % 5) - 2;
            const x = Math.cos(angle) * (beltRadius + radiusOffset);
            const y = Math.sin(angle) * (beltRy + radiusOffset / 2);
            const projectSize = getSizeRatio(lang.repositories[moonIndex]?.size);
            const radius = 1.1 + projectSize * 1.8;
            const majorMoon = majorMoons.has(moonIndex);
            return `<circle class="moon${majorMoon ? ' major-moon' : ''}" cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${radius.toFixed(2)}" fill="#d8dee9" opacity="${majorMoon ? '.95' : '.65'}" stroke="${majorMoon ? '#fff' : 'none'}" stroke-width=".6"/>`;
          }).join('');
          return `
            <ellipse class="asteroid-belt-inner" rx="${beltRadius - 3}" ry="${beltRy - 1.5}" fill="none" stroke="${lang.color}" stroke-opacity=".12" stroke-width="1"/>
            <ellipse class="asteroid-belt-outer" rx="${beltRadius + 3}" ry="${beltRy + 1.5}" fill="none" stroke="${lang.color}" stroke-opacity=".22" stroke-width="1" stroke-dasharray="2 4"/>
            <g>
              <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${70 + index * 8}s" repeatCount="indefinite"/>
              ${asteroids}
              ${beltMoons}
            </g>
          `;
        })()
        : lang.repositories.map((repo, moonIndex) => {
          const projectSize = getSizeRatio(repo.size);
          const radius = 1.5 + projectSize * 2.2;
          return `
            <g>
              <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${16 + moonIndex * 6}s" repeatCount="indefinite"/>
              <circle class="moon" cx="${planetRadius + 8 + moonIndex * 5}" cy="0" r="${radius.toFixed(2)}" fill="#d8dee9"/>
            </g>
          `;
        }).join('');
      const label = `${escapeXml(lang.name)} ${lang.pct}%`;

      orbitEllipses.push(`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-dasharray="3 6"/>`);
      return `
        <path id="${orbitId}" d="M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0" fill="none"/>
        <g>
          <g>
            <circle r="${planetRadius}" fill="${lang.color}"/>
            <circle r="${planetRadius}" fill="url(#shade)"/>
            <g aria-label="${escapeXml(lang.name)} logo">${getLanguageLogo(lang.name, lang.label, isDark)}</g>
            ${moons}
            <text y="${planetRadius + 17}" font-family="ui-monospace,monospace" font-size="11" fill="#e6edf3" text-anchor="middle">${label}</text>
          </g>
          <animateMotion dur="${duration}s" begin="${begin}s" repeatCount="indefinite">
            <mpath href="#${orbitId}" xlink:href="#${orbitId}"/>
          </animateMotion>
        </g>
      `;
    }).join('');

    const comets = recentCommits.slice(0, cometCount).map((commit, index) => {
      const fromRight = Math.random() < 0.5;
      const startX = fromRight ? 810 : 70;
      const endX = fromRight ? 70 : 810;
      const startY = 55 + Math.random() * 45;
      const endY = 420 + Math.random() * 45;
      const duration = 18 + Math.random() * 4;
      const delay = index * 15 + Math.random() * 2;
      const repoSize = repositorySizes.get(commit.repoName.toLowerCase());
      const sizeRatio = getSizeRatio(repoSize);
      const headRadius = 2.4 + sizeRatio * 2.4;
      const glowRadius = headRadius * 3.2;
      const tailLength = 60 + sizeRatio * 100;
      const tailWidth = 2 + sizeRatio * 5;
      const tailX = fromRight ? tailLength : -tailLength;
      const tailY = -tailLength * 0.24;
      const tailGradient = fromRight ? 'url(#comet-tail-right)' : 'url(#comet-tail-left)';
      const tail = `M0,${(-tailWidth).toFixed(1)} Q${(tailX * 0.45).toFixed(1)},${(tailY - tailWidth * 0.4).toFixed(1)} ${tailX.toFixed(1)},${tailY.toFixed(1)} Q${(tailX * 0.45).toFixed(1)},${(tailY + tailWidth * 0.4).toFixed(1)} 0,${tailWidth.toFixed(1)} Z`;
      const message = commit.message.length > 24 ? `${commit.message.slice(0, 21)}...` : commit.message;
      const commitLabel = `${commit.repoName}${commit.sha ? ` · ${commit.sha}` : ''}`;
      const textX = fromRight ? tailLength * 0.6 + 10 : -tailLength * 0.6 - 10;
      const textAnchor = fromRight ? 'start' : 'end';
      return `
      <g class="comet" transform="translate(${startX},${startY.toFixed(1)})">
        <g opacity="0">
          <animateMotion dur="${duration.toFixed(2)}s" begin="${delay.toFixed(2)}s" repeatCount="indefinite" path="M0,0 L${endX - startX},${(endY - startY).toFixed(1)}"/>
          <animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.03;0.65;0.9;1" dur="${duration.toFixed(2)}s" begin="${delay.toFixed(2)}s" repeatCount="indefinite"/>
          <path class="comet-tail" d="${tail}" fill="${tailGradient}"/>
          <line x1="0" y1="0" x2="${tailX.toFixed(1)}" y2="${tailY.toFixed(1)}" stroke="#fff" stroke-opacity=".4" stroke-width="${(tailWidth * 0.25).toFixed(2)}" stroke-linecap="round"/>
          <circle r="${glowRadius.toFixed(2)}" fill="url(#comet-glow)" opacity=".8"/>
          <circle r="${headRadius.toFixed(2)}" fill="#fff" stroke="#bae6fd" stroke-width="1"/>
          <text x="${textX.toFixed(1)}" y="-4" text-anchor="${textAnchor}" font-family="ui-monospace,monospace" font-size="8" fill="#fff" opacity=".95">${escapeXml(message)}</text>
          <text x="${textX.toFixed(1)}" y="9" text-anchor="${textAnchor}" font-family="ui-monospace,monospace" font-size="7" fill="${muted}">${escapeXml(commitLabel)}</text>
        </g>
      </g>
    `;
    }).join('');

    const bg = isDark ? '#05070f' : '#f8fafc';
    const text = isDark ? '#e6edf3' : '#0f172a';
    const avatarMarkup = avatarImage
      ? `<image href="${avatarImage}" x="${cx - 34}" y="${cy - 34}" width="68" height="68" clip-path="url(#face)"/>`
      : `<text x="${cx}" y="${cy + 5}" text-anchor="middle" font-family="ui-monospace,monospace" font-size="24" font-weight="700" fill="#3f2a00">${escapeXml(safeUsername.slice(0, 1).toUpperCase())}</text>`;

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="880" height="520" viewBox="0 0 880 520" role="img" aria-label="${escapeXml(`${safeUsername}'s top languages as planets`)}">
        <style>
          .pulse{animation:pulse 4s ease-in-out infinite}
          @keyframes pulse{50%{transform:scale(1.12)}}
          @media (prefers-reduced-motion: reduce){*{animation:none!important}}
        </style>
        <defs>
          <clipPath id="space"><rect width="880" height="520" rx="16"/></clipPath>
          <clipPath id="face"><circle cx="${cx}" cy="${cy}" r="34"/></clipPath>
          <radialGradient id="sunglow"><stop offset="0" stop-color="#ffd36b" stop-opacity=".55"/><stop offset="1" stop-color="#ffd36b" stop-opacity="0"/></radialGradient>
          <radialGradient id="star-glow"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset=".35" stop-color="#dbeafe" stop-opacity=".65"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <radialGradient id="comet-glow"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
          <linearGradient id="comet-tail-left" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a78bfa" stop-opacity="0"/><stop offset=".55" stop-color="#c4b5fd" stop-opacity=".3"/><stop offset="1" stop-color="#fff" stop-opacity=".9"/></linearGradient>
          <linearGradient id="comet-tail-right" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".45" stop-color="#c4b5fd" stop-opacity=".3"/><stop offset="1" stop-color="#a78bfa" stop-opacity="0"/></linearGradient>
          <radialGradient id="shade" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></radialGradient>
        </defs>
        <g clip-path="url(#space)">
          <rect width="880" height="520" fill="${bg}"/>
          ${stars}
          <text x="28" y="39" fill="${text}" font-family="ui-monospace,monospace" font-size="12" letter-spacing="1.5">LANGUAGE_ORBITAL_SYSTEM <tspan fill="${muted}">@${escapeXml(safeUsername.toUpperCase())}</tspan></text>
          <text x="852" y="39" fill="${muted}" font-family="ui-monospace,monospace" font-size="10" text-anchor="end">CATALOGUED REPOSITORIES: ${totalCount}</text>
          ${orbitEllipses.join('')}
          ${orbitsAndPlanets}
          <circle cx="${cx}" cy="${cy}" r="90" fill="url(#sunglow)" class="pulse" style="transform-origin:${cx}px ${cy}px"/>
          <circle cx="${cx}" cy="${cy}" r="38" fill="#ffd36b"/>
          ${avatarMarkup}
          ${comets}
          <text x="28" y="493" fill="${muted}" font-family="ui-monospace,monospace" font-size="10">gitcanvasbd.vercel.app</text>
          <text x="852" y="493" fill="${muted}" font-family="ui-monospace,monospace" font-size="10" text-anchor="end">planets = languages · moons = repos · comets = recent commits</text>
          ${commitStatus ? `<text x="28" y="475" fill="${muted}" font-family="ui-monospace,monospace" font-size="9">${escapeXml(commitStatus)}</text>` : ''}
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
