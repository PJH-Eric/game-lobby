const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const output = path.join(root, 'dist');
const shareImagePath = 'assets/og-image-island.png';
const files = [
  'index.html',
  'styles.css',
  'i18n.js',
  'locales.js',
  'app.js',
  'analytics.js',
  'favicon.svg',
  'favicon-96.png',
  'favicon.ico',
  'apple-touch-icon.png',
  path.join('icons', 'icon-192.png'),
  path.join('icons', 'icon-512.png'),
  path.join('config', 'games.json'),
  path.join('assets', 'og-image.png'),
  shareImagePath,
];

const config = JSON.parse(fs.readFileSync(path.join(root, 'config', 'games.json'), 'utf8'));
const siteUrl = String(config.siteUrl || '').replace(/\/?$/, '/');
if (!/^https:\/\//.test(siteUrl)) throw new Error('config/games.json 的 siteUrl 必須是 https 網址');

const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));
/* JSON-LD 放進 <script> 時要避開 "</script>" 與 "<!--" */
const safeJson = (value) => JSON.stringify(value, null, 2).replace(/</g, '\\u003c');

const games = config.games;
const names = games.map((game) => game.title);
const pageTitle = `${config.title}｜免費線上多人小遊戲・免下載・手機平板可玩`;
const description = `${config.title}：免費線上多人小遊戲大廳，免下載、打開網頁就能玩，手機、平板、電腦都可以，親子與小朋友同樂也適合。收錄${names.join('、')}，支援單機、電腦對戰與線上房間。`;
const ogImage = `${siteUrl}${shareImagePath}`;
const ogImageAlt = `${config.title}的吉祥物戴著黃帽，身旁是星星配對牌和積木。`;

/* Google Search Console 的 HTML 標籤驗證碼（選填）：
 * 預設讀 config/games.json 的 googleSiteVerification；
 * 若設了環境變數 GOOGLE_SITE_VERIFICATION（例如 GitHub Actions 變數）則以它為準。 */
const verification = String(process.env.GOOGLE_SITE_VERIFICATION || config.googleSiteVerification || '').trim();

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}#website`,
      url: siteUrl,
      name: config.title,
      description,
      image: ogImage,
      inLanguage: 'zh-Hant',
    },
    {
      '@type': 'ItemList',
      '@id': `${siteUrl}#games`,
      name: `${config.title}的遊戲清單`,
      numberOfItems: games.length,
      itemListElement: games.map((game, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: game.launchUrl,
        name: game.title,
        image: game.imageUrl,
      })),
    },
  ],
};

const headTags = [
  verification ? `<meta name="google-site-verification" content="${escapeHtml(verification)}">` : '',
  `<link rel="canonical" href="${escapeHtml(siteUrl)}">`,
  '<meta name="robots" content="index, follow, max-image-preview:large">',
  '<meta property="og:type" content="website">',
  '<meta property="og:locale" content="zh_TW">',
  `<meta property="og:site_name" content="${escapeHtml(config.title)}">`,
  `<meta property="og:title" content="${escapeHtml(pageTitle)}">`,
  `<meta property="og:description" content="${escapeHtml(description)}">`,
  `<meta property="og:url" content="${escapeHtml(siteUrl)}">`,
  `<meta property="og:image" content="${escapeHtml(ogImage)}">`,
  '<meta property="og:image:type" content="image/png">',
  '<meta property="og:image:width" content="1200">',
  '<meta property="og:image:height" content="630">',
  `<meta property="og:image:alt" content="${escapeHtml(ogImageAlt)}">`,
  '<meta name="twitter:card" content="summary_large_image">',
  `<meta name="twitter:title" content="${escapeHtml(pageTitle)}">`,
  `<meta name="twitter:description" content="${escapeHtml(description)}">`,
  `<meta name="twitter:image" content="${escapeHtml(ogImage)}">`,
  `<meta name="twitter:image:alt" content="${escapeHtml(ogImageAlt)}">`,
  `<script type="application/ld+json">\n${safeJson(jsonLd)}\n</script>`,
].filter(Boolean).join('\n  ');

/* 無 JS 時提供完整且依語系標記的玩法文字；一般大廳畫面不會顯示此備援內容。 */
const fallbackLocales = [
  { key: 'zh-Hant', title: '遊戲玩法', modes: '玩法模式', controls: '操作方式' },
  { key: 'zh-Hans', title: '游戏玩法', modes: '玩法模式', controls: '操作方式' },
  { key: 'en', title: 'How to Play', modes: 'Game modes', controls: 'Controls' },
];
const localizedGame = (game, locale) => locale.key === 'zh-Hant' ? {
  title: game.title,
  description: game.description,
  modes: game.modes,
  controls: game.controls,
} : game.i18n[locale.key];
const renderGameFallback = (game, locale) => {
  const text = localizedGame(game, locale);
  if (!text || !text.title || !text.description || !Array.isArray(text.modes) || !text.controls) {
    throw new Error(`${game.id} 缺少 ${locale.key} 的玩法文案`);
  }
  const modes = text.modes.map(escapeHtml).join(locale.key === 'en' ? ', ' : '、');
  const punctuation = locale.key === 'en' ? ': ' : '：';
  return `<li><a href="${escapeHtml(game.launchUrl)}"><img class="seo-game-cover" src="${escapeHtml(game.imageUrl)}" width="1200" height="675" loading="lazy" decoding="async" alt="${escapeHtml(text.title)} 遊戲封面">${escapeHtml(text.title)}</a><p>${escapeHtml(text.description)}</p><p><strong>${locale.modes}${punctuation}</strong>${modes}</p><p><strong>${locale.controls}${punctuation}</strong>${escapeHtml(text.controls)}</p></li>`;
};
const gamesFallback = `<noscript><div class="seo-games">\n${fallbackLocales.map((locale) => (
  `            <section lang="${locale.key}"><h2>${locale.title}</h2><ul>${games.map((game) => renderGameFallback(game, locale)).join('')}</ul></section>`
)).join('\n')}\n          </div></noscript>`;

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${escapeHtml(siteUrl)}</loc>
    <lastmod>${new Date().toISOString().slice(0, 10)}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}sitemap.xml\n`;

// 僅在 AdSense 審查與隱私設定完成後，指定大廳的手動廣告單元 ID。
const lobbyAdSlot = (process.env.ADSENSE_LOBBY_AD_SLOT || '').trim();
if (lobbyAdSlot && !/^\d{10}$/.test(lobbyAdSlot)) {
  throw new Error('ADSENSE_LOBBY_AD_SLOT 必須是 10 位數廣告單元 ID');
}
const lobbyAd = lobbyAdSlot ? `
      <aside class="lobby-ad" aria-label="廣告">
        <span class="lobby-ad-label" data-i18n="ads.label">廣告</span>
        <ins class="adsbygoogle" style="display:block"
             data-ad-client="ca-pub-5503628293995583"
             data-ad-slot="${lobbyAdSlot}"
             data-tag-for-age-treatment="1"></ins>
        <script>
          if (location.hostname === 'pjh-eric.github.io' && /^\\/game-lobby\\/(?:index\\.html)?$/.test(location.pathname)) {
            const placement = document.currentScript.closest('.lobby-ad');
            const ad = placement.querySelector('.adsbygoogle');
            const width = 320;
            const height = 50;
            const fits = () => placement.clientWidth >= width &&
              !(window.innerWidth > window.innerHeight && window.innerHeight < 500);
            if (!fits() || !window.IntersectionObserver) {
              placement.remove();
            } else {
              ad.style.width = width + 'px';
              ad.style.height = height + 'px';
              const removePlacement = () => {
                observer.disconnect();
                placement.remove();
                window.removeEventListener('resize', removeIfTooNarrow);
              };
              const removeIfTooNarrow = () => { if (!fits()) removePlacement(); };
              const observer = new IntersectionObserver(entries => {
                if (!entries.some(entry => entry.isIntersecting) || document.hidden || !fits()) return;
                observer.disconnect();
                const script = document.createElement('script');
                script.async = true;
                script.crossOrigin = 'anonymous';
                script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5503628293995583';
                script.onload = () => {
                  if (ad.isConnected && fits()) {
                    (window.adsbygoogle = window.adsbygoogle || []).push({});
                  }
                };
                script.onerror = removePlacement;
                document.head.appendChild(script);
              }, { threshold: 0.1 });
              window.addEventListener('resize', removeIfTooNarrow);
              observer.observe(ad);
            }
          }
        </script>
      </aside>` : '';

const oraclePilotOrigins = JSON.parse(process.env.ORACLE_PILOT_ORIGINS || '{}');
const oraclePilotGames = new Set(['draw-guess', 'guess-ab', 'amaze-go', 'stair-kids', 'house-stack']);
if (!oraclePilotOrigins || typeof oraclePilotOrigins !== 'object' || Array.isArray(oraclePilotOrigins)) {
  throw new Error('ORACLE_PILOT_ORIGINS 必須是遊戲代號對應 Oracle HTTPS 網址的 JSON 物件');
}
for (const [game, value] of Object.entries(oraclePilotOrigins)) {
  if (!oraclePilotGames.has(game) || typeof value !== 'string') {
    throw new Error(`ORACLE_PILOT_ORIGINS 含未支援的遊戲設定：${game}`);
  }
  const url = new URL(value);
  if (url.protocol !== 'https:' || value !== url.origin) {
    throw new Error(`ORACLE_PILOT_ORIGINS 必須提供 HTTPS origin：${game}`);
  }
}

fs.rmSync(output, { recursive: true, force: true });
fs.mkdirSync(path.join(output, 'config'), { recursive: true });
fs.mkdirSync(path.join(output, 'assets'), { recursive: true });
fs.mkdirSync(path.join(output, 'icons'), { recursive: true });

for (const relativeFile of files) {
  fs.copyFileSync(path.join(root, relativeFile), path.join(output, relativeFile));
}

const backendScripts = ['backend-router.js', 'site-backend.js'].map(file =>
  fs.readFileSync(path.join(root, 'cloudflare', file), 'utf8'));
const backendRouting = backendScripts.join('\n').replace('/* ORACLE_PILOT_ORIGINS */ {}',
  () => JSON.stringify(oraclePilotOrigins));
fs.writeFileSync(path.join(output, 'backend-routing.js'), backendRouting, 'utf8');

const indexPath = path.join(output, 'index.html');
let html = fs.readFileSync(indexPath, 'utf8');
const featured = games.find((game) => game.id === config.featuredGameId);
if (featured) {
  html = html
    .replace('class="featured-game" hidden', () =>
      `class="featured-game" data-game-id="${escapeHtml(featured.id)}" href="${escapeHtml(featured.launchUrl)}"`)
    .replace('<img class="featured-icon" alt="" width="48" height="48">', () =>
      `<img class="featured-icon" src="${escapeHtml(featured.iconUrl)}" alt="" width="48" height="48">`)
    .replace('<!--FEATURE:TITLE-->', () => escapeHtml(featured.title))
    .replace('<!--FEATURE:TEXT-->', () => escapeHtml(featured.featureText || featured.eyebrow));
}
for (const marker of ['<!--SEO:HEAD-->', '<!--SEO:GAMES-->', '<!--ADSENSE:LOBBY-->']) {
  if (!html.includes(marker)) throw new Error(`index.html 缺少標記 ${marker}`);
}
html = html
  .replace('<!--SEO:HEAD-->', () => headTags)
  .replace('<!--SEO:GAMES-->', () => gamesFallback)
  .replace('<!--ADSENSE:LOBBY-->', () => lobbyAd);
fs.writeFileSync(indexPath, html, 'utf8');

fs.writeFileSync(path.join(output, 'sitemap.xml'), sitemap, 'utf8');
fs.writeFileSync(path.join(root, 'robots.txt'), robots, 'utf8');
fs.writeFileSync(path.join(output, 'robots.txt'), robots, 'utf8');
fs.writeFileSync(path.join(output, '.nojekyll'), '', 'utf8');
console.log(`GitHub Pages 建置完成：${path.relative(root, output)}（含 SEO 標籤、sitemap.xml）`);
