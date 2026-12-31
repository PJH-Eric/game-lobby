const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const { spawn, spawnSync } = require('node:child_process');
const {
  createReportRequest,
  createPlaysReportRequest,
  createGamePlaysReportRequest,
  createGamePlaysByPagePathReportRequest,
  gameIdCutoverDate,
  getAnalyticsCounts,
  getAnalyticsSnapshot,
} = require('../scripts/update-ga-visitor-count');

const root = path.resolve(__dirname, '..');
const configPath = path.join(root, 'config', 'games.json');
const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

assert.equal(config.version, 1);
assert.equal(config.games.length, 25);
const paintTurf = config.games.find((game) => game.id === 'paint-turf');
assert.ok(paintTurf, '清單要包含顏料搶地盤');
assert.equal(paintTurf.icon, 'paint');
assert.ok(paintTurf.modes.includes('線上房間') && paintTurf.modes.includes('三段 AI'), '顏料搶地盤有電腦對戰與線上房間');
const cometCrash = config.games.find((game) => game.id === 'comet-crash');
assert.ok(cometCrash, '清單要包含隕石撞地球');
assert.equal(cometCrash.icon, 'comet');
assert.ok(!cometCrash.modes.some((mode) => /線上|電腦|AI/.test(mode)), '隕石撞地球是純單機');
const fruitSlice = config.games.find((game) => game.id === 'fruit-slice');
assert.ok(fruitSlice, '清單要包含水果切切樂');
assert.equal(fruitSlice.icon, 'slice');
assert.ok(!fruitSlice.modes.some((mode) => /線上|電腦|AI/.test(mode)), '水果切切樂是純單機');
const diceStamp = config.games.find((game) => game.id === 'dice-stamp');
assert.ok(diceStamp, '清單要包含骰子蓋印章');
assert.equal(diceStamp.icon, 'dice');
assert.ok(!diceStamp.modes.some((mode) => /線上|電腦|AI/.test(mode)), '骰子蓋印章是純單機');
const dotGarden = config.games.find((game) => game.id === 'dot-garden');
assert.ok(dotGarden, '清單要包含點點花園');
assert.equal(dotGarden.launchUrl, 'https://pjh-eric.github.io/dot-garden/');
assert.equal(dotGarden.icon, 'garden');
assert.equal(dotGarden.category, 'brain');
assert.ok(!dotGarden.modes.some((mode) => /電腦|AI/.test(mode)), '點點花園沒有電腦對手');
assert.ok(!config.games.some((game) => game.id === 'ultimate-code'), '大廳不列出終極密碼');
assert.ok(!config.games.some((game) => game.id === 'merge-zoo'), '大廳不列出合成動物園');
const traceKids = config.games.find((game) => game.id === 'trace-kids');
assert.ok(traceKids, '清單要包含描描寫字本');
assert.equal(traceKids.launchUrl, 'https://pjh-eric.github.io/trace-kids/');
assert.equal(traceKids.iconUrl, traceKids.launchUrl + 'favicon-96.png');
assert.equal(traceKids.icon, 'trace');
assert.equal(traceKids.category, 'brain');
assert.ok(!traceKids.modes.some((mode) => /線上|電腦|AI/.test(mode)), '描描寫字本是純單機');
assert.ok(!config.games.some((game) => game.id === 'bumper-sumo'), '大廳不列出碰碰車大亂鬥');
const angelStrategy = config.games.find((game) => game.id === 'angel-strategy');
assert.ok(angelStrategy, '清單要包含天使的策略');
assert.equal(angelStrategy.launchUrl, 'https://pjh-eric.github.io/angel-strategy/');
assert.equal(angelStrategy.icon, 'angel');
assert.ok(!angelStrategy.modes.some((mode) => /電腦|AI/.test(mode)), '天使的策略沒有電腦對手');
const pipeConnect = config.games.find((game) => game.id === 'pipe-connect');
assert.ok(pipeConnect, '清單要包含水管接通');
assert.equal(pipeConnect.launchUrl, 'https://pjh-eric.github.io/pipe-connect/');
assert.equal(pipeConnect.icon, 'pipe');
assert.ok(!pipeConnect.modes.some((mode) => /線上|電腦|AI/.test(mode)), '水管接通是純單機，不可宣稱線上或電腦對戰');
const dominoPush = config.games.find((game) => game.id === 'domino-push');
assert.ok(dominoPush, '清單要包含推骨牌');
assert.equal(dominoPush.category, 'challenge');
assert.equal(dominoPush.launchUrl, 'https://pjh-eric.github.io/domino-push/');
assert.equal(dominoPush.icon, 'domino');
assert.ok(!dominoPush.modes.some((mode) => /線上|電腦|AI/.test(mode)), '推骨牌是純單機，不可宣稱線上或電腦對戰');
assert.equal(new Set(config.games.map((game) => game.id)).size, config.games.length);
assert.ok(config.games.some((game) => game.id === config.featuredGameId));
assert.ok(!config.games.some((game) => game.id === 'chinese-checkers'), '大廳不列出跳棋小島');
assert.ok(!config.games.some((game) => game.id === 'checkers-3d'), '大廳不列出 3D 跳棋');
assert.ok(!config.games.some((game) => game.id === 'heart-attack'), '大廳不列出海島心臟病');
assert.ok(!config.games.some((game) => game.id === 'richman'), '大廳暫不列出寶島大富翁');
const drawGuess = config.games.find((game) => game.id === 'draw-guess');
assert.ok(drawGuess, '清單要包含你畫我猜');
assert.equal(drawGuess.category, 'turn', '你畫我猜需歸類為回合策略');
assert.equal(drawGuess.launchUrl, 'https://pjh-eric.github.io/draw-guess/');
assert.equal(drawGuess.icon, 'drawguess');
assert.ok(!drawGuess.modes.some((mode) => /AI|電腦/.test(mode)), '你畫我猜已停用電腦對手，詳情不可宣稱 AI 模式');
assert.ok(!/電腦/.test(drawGuess.description), '你畫我猜的說明不可宣稱與電腦遊玩');
const stairKids = config.games.find((game) => game.id === 'stair-kids');
assert.ok(stairKids.tags.includes('閃避') && !stairKids.tags.includes('闖關'), '小朋友下樓梯是生存閃避玩法');
assert.equal(stairKids.badge, '生存');
const bombSquad = config.games.find((game) => game.id === 'bomb-squad');
assert.ok(bombSquad, '清單要包含炸彈小隊');
assert.equal(bombSquad.launchUrl, 'https://pjh-eric.github.io/bomb-squad/');
assert.equal(bombSquad.icon, 'bomb');
assert.ok(!config.games.some((game) => game.id === 'shoot-balloon'), '大廳不列出射氣球');
assert.ok(!config.games.some((game) => game.id === 'rainbow-bubble'), '大廳不列出彩虹泡泡砲');
const reversi = config.games.find((game) => game.id === 'reversi');
assert.ok(reversi, '清單要包含黑白棋');
assert.equal(reversi.launchUrl, 'https://pjh-eric.github.io/reversi/');
const poolDuel = config.games.find((game) => game.id === 'pool-duel');
const iceDuel = config.games.find((game) => game.id === 'curling-duel');
assert.ok(iceDuel, '清單要包含冰壺對決');
assert.equal(iceDuel.launchUrl, 'https://pjh-eric.github.io/curling-duel/');
assert.deepEqual(iceDuel.legacyAnalyticsGameIds, ['ice-duel'], '大廳要保留冰壺舊 GA game_id 的歷史次數');
assert.equal(iceDuel.icon, 'curling');
assert.equal(iceDuel.category, 'turn');
assert.ok(iceDuel.additionalCategories.includes('sports'));
assert.equal(poolDuel.category, 'turn', '撞球對決保留回合策略分類');
assert.ok(poolDuel.additionalCategories.includes('sports'), '撞球對決同時歸類為運動競技');
assert.ok(!config.games.some((game) => game.id === 'pinball-hoops'), '大廳不列出彈珠籃球');
for (const id of ['stair-kids', 'bomb-squad', 'maze-roll', 'house-stack']) {
  const game = config.games.find((item) => item.id === id);
  assert.equal(game.category, 'challenge', `${game.title} 要歸入動作挑戰`);
}
const amazeGo = config.games.find((game) => game.id === 'amaze-go');
assert.ok(amazeGo, '清單要包含箭頭解密');
assert.equal(amazeGo.launchUrl, 'https://pjh-eric.github.io/amaze-go/');
assert.ok(!config.games.some((game) => game.id === 'little-supermarket'));
assert.ok(!config.games.some((game) => game.id === 'bubble-battle'));
assert.ok(!config.games.some((game) => game.id === 'cat-dog-war'));
for (const game of config.games) {
  assert.ok(game.title && game.description && game.icon && game.launchUrl);
  assert.match(game.launchUrl, /^https?:\/\//);
  assert.match(game.publishedAt, /^\d{4}-\d{2}-\d{2}$/, game.id + ' 要有 ISO 上架日期');
  assert.equal(game.imageUrl, game.launchUrl + 'assets/images/cover.webp', `${game.id} must use its dedicated WebP cover`);
  assert.ok(Array.isArray(game.tags) && game.tags.length > 0);
}
for (const file of ['index.html', 'styles.css', 'app.js', 'server.js']) {
  assert.ok(fs.existsSync(path.join(root, file)), `${file} should exist`);
}

const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
assert.ok(appSource.includes('icons.garden = `<svg'), '點點花園要有專屬圖示');
assert.ok(appSource.includes('class="card-cover"'), '遊戲卡片要顯示專屬封面');
assert.ok(indexHtml.includes('id="game-sort"') && indexHtml.includes('role="listbox"'), '大廳要有自訂遊戲排序選單');
assert.ok(!/<select\b/i.test(indexHtml), '遊戲排序不可使用原生下拉選單');
for (const value of ['published-newest', 'published-oldest', 'plays-most', 'plays-least']) {
  assert.ok(indexHtml.includes('data-sort="' + value + '"'), '排序選單缺少 ' + value);
}
assert.ok(appSource.includes('card-play-count'), '卡片要顯示單款遊玩次數');
assert.ok(appSource.includes('image.remove()') && appSource.includes('icon.hidden = false'), '封面載入失敗時使用遊戲專屬 SVG 備援');
assert.ok(appSource.includes('drawguess: `<svg'), '你畫我猜要有專屬圖示');
assert.ok(appSource.includes('bomb: `<svg'), '炸彈小隊要有專屬圖示');
assert.ok(!appSource.includes('rainbow: `<svg'), '大廳不保留彩虹泡泡砲專屬圖示');
assert.ok(!appSource.includes('pinball: `<svg'), '大廳不保留彈珠籃球專屬圖示');
assert.ok(appSource.includes('angel: `<svg'), '天使的策略要有專屬圖示');
assert.ok(appSource.includes('pipe: `<svg'), '水管接通要有專屬圖示');
assert.ok(!appSource.includes("icons['bumper-sumo']"), '大廳不保留碰碰車專屬圖示');
assert.ok(appSource.includes('icons.trace = `<svg'), '描描寫字本要有專屬圖示');
const schulte = config.games.find((game) => game.id === 'schulte-table');
assert.ok(schulte, '清單要包含舒爾特方格');
assert.equal(schulte.launchUrl, 'https://pjh-eric.github.io/schulte-table/');
assert.equal(schulte.iconUrl, schulte.launchUrl + 'favicon-96.png');
assert.equal(schulte.imageUrl, schulte.launchUrl + 'assets/images/cover.webp');
assert.equal(schulte.icon, 'schulte');
assert.equal(schulte.category, 'action', '舒爾特方格比快速辨識，歸入反應派');
assert.ok(!schulte.modes.some((mode) => /電腦|AI/.test(mode)), '舒爾特方格沒有電腦對手');
assert.ok(appSource.includes('icons.schulte = `<svg'), '舒爾特方格要有專屬圖示');
assert.ok(!indexHtml.includes('target="_blank"'), '遊戲入口不應開啟新分頁');
assert.ok(!appSource.includes('window.open('), '遊戲卡片不應另外開啟新分頁');

/* 大廳的名字要跟著設定檔走。以前四個地方各寫死一份「遊戲小小島」，
 * 改 config 的 title 不會有任何反應；<title> 上那句「六個可愛小遊戲」
 * 在上架第七款（小朋友下樓梯）之後也數錯了。 */
assert.ok(config.title, 'config 要有 title');
assert.ok(appSource.includes('applyLobbyTitle(config)'), '讀完設定檔要套用標題');
assert.ok(appSource.includes('meta.title') && indexHtml.includes('data-i18n-title="meta.title"'), 'applyLobbyTitle 要透過字典改分頁標題（document.title 由 I18N.apply 套用）');
for (const id of ['brand-title', 'brand-link', 'footer-brand', 'page-description']) {
  assert.ok(indexHtml.includes(`id="${id}"`), `index.html 缺少可套用標題的節點：${id}`);
}
/* 備援字串（設定檔還沒讀到前顯示的那一份）不可以寫遊戲數量或列遊戲名字 ——
 * 那兩樣每次上架新遊戲都會過期，這次就是這樣壞的。 */
const head = indexHtml.slice(0, indexHtml.indexOf('</head>'));
assert.ok(!/[一二三四五六七八九十\d]+\s*個(?:可愛)?(?:小)?遊戲/.test(head),
  'index.html 的備援標題不可以寫死遊戲數量（數量由 applyLobbyTitle 從清單數出來）');
assert.deepEqual(config.games.filter((game) => head.includes(game.title)).map((game) => game.title), [],
  'index.html 的備援說明不可以列出遊戲名字');
assert.ok(head.includes(config.title), '備援標題要跟 config 的 title 同名');

/* SEO：建置時會把 canonical／OG／JSON-LD 與無 JS 後備清單塞進這兩個標記，
 * 並產生 sitemap.xml；標記或 siteUrl 被改掉就不會被 Google 收錄得完整。 */
assert.match(config.siteUrl || '', /^https:\/\/.+\/$/, 'config 要有以 / 結尾的 https siteUrl（供 canonical 與 sitemap）');
assert.ok(indexHtml.includes('<!--SEO:HEAD-->'), 'index.html 缺少 SEO:HEAD 標記');
assert.ok(indexHtml.includes('<!--SEO:GAMES-->'), 'index.html 缺少 SEO:GAMES 標記');
const shareImagePath = 'assets/og-image-island.png';
assert.ok(fs.existsSync(path.join(root, shareImagePath)), `要有社群分享圖 ${shareImagePath}`);
assert.ok(fs.existsSync(path.join(root, 'favicon.svg')), '要有 favicon.svg');

/* 確認輸出的無 JS 後備頁包含三語玩法與 robots sitemap，且只存在 noscript 中。 */
const pagesBuild = spawnSync(process.execPath, [path.join(root, 'scripts', 'build-pages.js')], { cwd: root, encoding: 'utf8' });
assert.equal(pagesBuild.status, 0, pagesBuild.stderr || pagesBuild.stdout);
const builtIndex = fs.readFileSync(path.join(root, 'dist', 'index.html'), 'utf8');
const featured = config.games.find((game) => game.id === config.featuredGameId);
const featureLink = builtIndex.match(/<a id="featured-game"[^>]*>[\s\S]*?<\/a>/)?.[0] || '';
assert.ok(featureLink.includes(`href="${featured.launchUrl}"`), '推薦入口要直接連到設定的遊戲');
assert.ok(featureLink.includes(featured.title) && featureLink.includes(featured.featureText || featured.eyebrow));
const expectedAdSlot = (process.env.ADSENSE_LOBBY_AD_SLOT || '').trim();
assert.ok(builtIndex.includes('https://pjh-eric.github.io/privacy/'));
assert.ok(builtIndex.includes('https://pjh-eric.github.io/about/'));
if (expectedAdSlot) {
  assert.equal((builtIndex.match(/<ins class="adsbygoogle"/g) || []).length, 1);
  assert.ok(builtIndex.includes(`data-ad-slot="${expectedAdSlot}"`));
  assert.ok(builtIndex.includes('data-tag-for-age-treatment="1"'));
  assert.ok(!builtIndex.includes('data-full-width-responsive='));
  assert.ok(!builtIndex.includes('data-ad-format='));
  assert.ok(builtIndex.includes('const width = 320;'));
  assert.ok(builtIndex.includes('const height = 50;'));
  assert.ok(builtIndex.includes('observer.observe(ad);'));
  assert.ok(builtIndex.indexOf('class="lobby-ad"') > builtIndex.indexOf('id="how-to"'));
} else {
  assert.ok(!builtIndex.includes('adsbygoogle'));
}
const shareImageUrl = new URL(shareImagePath, config.siteUrl).href;
assert.ok(builtIndex.includes(`property="og:image" content="${shareImageUrl}"`));
assert.ok(builtIndex.includes(`name="twitter:image" content="${shareImageUrl}"`));
assert.ok(fs.existsSync(path.join(root, 'dist', shareImagePath)), '建置產物要包含新的社群分享圖');
assert.match(builtIndex, /<noscript><div class="seo-games">[\s\S]*<\/div><\/noscript>/);
for (const game of config.games) {
  assert.ok(builtIndex.includes(`src="${game.imageUrl}"`), `${game.id} 的無 JS 備援要包含遊戲封面`);
}
const escapeHtml = (value) => String(value).replace(/[&<>"']/g, (char) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));
for (const locale of ['zh-Hant', 'zh-Hans', 'en']) {
  for (const game of config.games) {
    const text = locale === 'zh-Hant' ? game : game.i18n[locale];
    assert.ok(builtIndex.includes(`<section lang="${locale}">`));
    for (const value of [text.title, text.description, ...text.modes, text.controls]) {
      assert.ok(builtIndex.includes(escapeHtml(value)), `${game.id} 缺少 ${locale} 玩法文字：${value}`);
    }
  }
}
const builtRobots = fs.readFileSync(path.join(root, 'dist', 'robots.txt'), 'utf8');
assert.ok(builtRobots.includes(`Sitemap: ${config.siteUrl}sitemap.xml`));
assert.equal(fs.readFileSync(path.join(root, 'robots.txt'), 'utf8'), builtRobots, '來源 robots.txt 必須與部署檔一致');

/* 分類與標籤規則：
 * 1. 每款遊戲的 category 都要有對應的篩選鈕與中文名稱，而且每個篩選鈕底下至少有一款遊戲（不留空分類）。
 * 2. 標籤用統一詞彙，不再出現「AI 對戰／AI 對手／四段 AI」這類同義不同寫法。
 * 3. 「新遊戲」徽章只給最新上架的少數幾款，避免全部都是新遊戲而失去辨識度。 */
const chipCategories = [...indexHtml.matchAll(/data-filter="([a-z]+)"/g)].map((match) => match[1]).filter((key) => key !== 'all');
const labelMatch = appSource.match(/const categoryLabels = \{([^}]*)\}/);
assert.ok(labelMatch, 'app.js 要有 categoryLabels');
const labelKeys = [...labelMatch[1].matchAll(/(\w+):/g)].map((match) => match[1]);
assert.deepEqual([...chipCategories].sort(), [...labelKeys].sort(), '篩選鈕與 categoryLabels 的分類要一致');
for (const key of chipCategories) {
  assert.ok(config.games.some((game) => [game.category, ...(game.additionalCategories || [])].includes(key)), `分類 ${key} 底下沒有任何遊戲`);
}
for (const game of config.games) {
  const categories = [game.category, ...(game.additionalCategories || [])];
  assert.equal(new Set(categories).size, categories.length, `${game.id} 的分類不可重複`);
  for (const category of categories) {
    assert.ok(chipCategories.includes(category), `${game.id} 的分類 ${category} 沒有對應篩選鈕`);
  }
}
const allowedTags = new Set(['記憶', '邏輯', '數字', '消除', '畫畫', '派對', '策略', '3D', '棋類', '卡牌', '反應', '闖關', '閃避', '動作', '射擊', '運動',
  '幼幼班', '單機', '電腦對戰', '線上多人', '線上雙人', '觀戰']);
/* 線上固定只能兩個人的遊戲（各遊戲 repo 的規劃書／README 寫明 2 人）寫「線上雙人」，其餘寫「線上多人」 */
const twoPlayerOnly = new Set(['flip-match', 'stair-kids', 'pool-duel', 'reversi', 'curling-duel']);
/* 純單機遊戲（沒有線上、電腦對手與觀戰） */
const soloOnly = new Set(['domino-push', 'pipe-connect', 'trace-kids', 'dice-stamp', 'fruit-slice', 'comet-crash']);
const kidsGames = new Set(['fruit-link', 'stair-kids', 'bomb-squad',
  'pool-duel', 'reversi', 'amaze-go', 'maze-roll', 'house-stack', 'snake-3d', 'domino-push', 'guess-ab', 'angel-strategy', 'pipe-connect', 'trace-kids', 'schulte-table', 'dot-garden', 'dice-stamp', 'fruit-slice', 'comet-crash']);
const featureTags = ['幼幼班', '單機', '電腦對戰', '線上雙人', '線上多人', '觀戰'];
const tagTranslations = {
  記憶: 'Memory', 邏輯: 'Logic', 數字: 'Numbers', 消除: 'Matching', 畫畫: 'Drawing', 派對: 'Party',
  策略: 'Strategy', '3D': '3D', 棋類: 'Board Game', 卡牌: 'Cards', 反應: 'Reflex', 闖關: 'Levels',
  閃避: 'Dodging', 動作: 'Action', 射擊: 'Shooting', 運動: 'Sports', 幼幼班: 'Little Kids', 單機: 'Solo',
  電腦對戰: 'vs Computer', 線上多人: 'Online Multiplayer', 線上雙人: 'Online 2-Player', 觀戰: 'Spectate',
};
for (const game of config.games) {
  assert.equal(game.tags.includes('線上雙人'), twoPlayerOnly.has(game.id), `${game.id} 的人數標籤要寫${twoPlayerOnly.has(game.id) ? '線上雙人' : '線上多人'}`);
  assert.ok(!(game.tags.includes('線上雙人') && game.tags.includes('線上多人')), `${game.id} 不可同時是雙人與多人`);
  assert.equal(game.tags.includes('線上多人'), game.id !== 'sudoku' && !twoPlayerOnly.has(game.id) && !soloOnly.has(game.id), `${game.id} 的多人標籤要符合實際模式`);
  assert.equal(game.tags.includes('幼幼班'), kidsGames.has(game.id), `${game.id} 的幼幼班標籤要符合實際難度`);
  assert.ok(game.tags.includes('單機'), `${game.id} 要標示單機模式`);
  assert.equal(game.tags.includes('電腦對戰'), !['sudoku', 'fruit-link', 'draw-guess', 'guess-ab', 'angel-strategy', 'schulte-table', 'dot-garden'].includes(game.id) && !soloOnly.has(game.id), `${game.id} 的電腦對戰標籤要符合實際功能`);
  assert.equal(game.tags.includes('觀戰'), game.id !== 'flip-match' && !soloOnly.has(game.id), `${game.id} 的觀戰標籤要符合實際功能`);
  const gameplayTags = game.tags.filter((tag) => !featureTags.includes(tag));
  assert.equal(gameplayTags.length, 2, `${game.id} 的玩法特色標籤數量要符合分類`);
  assert.deepEqual(game.tags, [...gameplayTags, ...featureTags.filter((tag) => game.tags.includes(tag))], `${game.id} 的標籤順序要一致`);
  assert.deepEqual(game.i18n.en.tags, game.tags.map((tag) => tagTranslations[tag]), `${game.id} 的英文標籤要逐一對應中文`);
}
for (const game of config.games) {
  assert.ok(game.tags.length <= 7, `${game.id} 的標籤不要超過 7 個`);
  assert.equal(new Set(game.tags).size, game.tags.length, `${game.id} 的標籤有重複`);
  for (const tag of game.tags) {
    assert.ok(allowedTags.has(tag), `${game.id} 的標籤「${tag}」不在統一詞彙裡（新增標籤請同步更新 tests/verify.js 與 README）`);
  }
}
assert.ok(config.games.filter((game) => /^新/.test(game.badge)).length <= 2, '「新遊戲」徽章最多給兩款');

async function verifyGaVisitorCountApi() {
  const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const serviceAccount = {
    client_email: 'ga-reader@example.iam.gserviceaccount.com',
    private_key: privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(),
    token_uri: 'https://oauth2.googleapis.com/token',
  };
  const calls = [];
  const fetchImpl = async (url, options) => {
    calls.push({ url, options });
    if (url === serviceAccount.token_uri) {
      const form = new URLSearchParams(options.body);
      const assertion = form.get('assertion');
      const [header, payload, signature] = assertion.split('.');
      const unsigned = `${header}.${payload}`;
      assert.equal(form.get('grant_type'), 'urn:ietf:params:oauth:grant-type:jwt-bearer');
      assert.ok(crypto.verify('RSA-SHA256', Buffer.from(unsigned), publicKey, Buffer.from(signature, 'base64url')));
      assert.equal(JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')).scope,
        'https://www.googleapis.com/auth/analytics.readonly');
      return { ok: true, json: async () => ({ access_token: 'mock-access-token' }) };
    }

    assert.equal(url, 'https://analyticsdata.googleapis.com/v1beta/properties/123456789:runReport');
    assert.equal(options.headers.authorization, 'Bearer mock-access-token');
    const body = JSON.parse(options.body);
    if (body.dimensions?.[0]?.name === 'pagePath') {
      assert.deepEqual(body, createGamePlaysByPagePathReportRequest({ startDate: '2020-01-01', endDate: '2026-11-19' }));
      return {
        ok: true,
        json: async () => ({
          rows: [
            { dimensionValues: [{ value: '/flip-match/' }], metricValues: [{ value: '87' }] },
            { dimensionValues: [{ value: '/sudoku' }], metricValues: [{ value: '12' }] },
            { dimensionValues: [{ value: '/curling-duel/' }], metricValues: [{ value: '23' }] },
          ],
        }),
      };
    }
    assert.notEqual(body.dimensions?.[0]?.name, 'customEvent:game_id', '11/20 前只能用 pagePath 查遊戲次數');
    if (body.dimensionFilter) {
      assert.deepEqual(body, createPlaysReportRequest());
      assert.equal(body.dimensionFilter.filter.stringFilter.value, 'game_start');
      return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '1234' }] }] }) };
    }
    assert.deepEqual(body, createReportRequest());
    return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '42' }] }] }) };
  };

  const counts = await getAnalyticsCounts({ propertyId: '123456789', serviceAccount, fetchImpl });
  assert.deepEqual(counts, { users: 42, plays: 1234 });
  assert.equal(calls.length, 3);
  const snapshot = await getAnalyticsSnapshot({ propertyId: '123456789', serviceAccount, fetchImpl, today: '2026-11-19' });
  const expectedGameCounts = Object.fromEntries(config.games.map((game) => [game.id, 0]));
  expectedGameCounts['flip-match'] = 87;
  expectedGameCounts.sudoku = 12;
  expectedGameCounts['curling-duel'] = 23;
  assert.deepEqual(snapshot, { users: 42, plays: 122, allGameStarts: 1234, gamePlays: expectedGameCounts, gamePlayDimension: 'pagePath' });
  assert.equal(snapshot.plays, Object.values(snapshot.gamePlays).reduce((total, count) => total + count, 0));
  assert.equal(calls.length, 7);

  const fallbackFetch = async (url, options) => {
    if (url === serviceAccount.token_uri) return { ok: true, json: async () => ({ access_token: 'mock-access-token' }) };
    const body = JSON.parse(options.body);
    if (body.dimensions?.[0]?.name === 'pagePath') return { ok: false, status: 400, text: async () => 'pagePath unavailable' };
    assert.notEqual(body.dimensions?.[0]?.name, 'customEvent:game_id', '切換日前不可改用 game_id 補查');
    if (body.dimensionFilter) return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '1234' }] }] }) };
    return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '42' }] }] }) };
  };
  const fallbackSnapshot = await getAnalyticsSnapshot({ propertyId: '123456789', serviceAccount, fetchImpl: fallbackFetch, today: '2026-11-19' });
  assert.equal(fallbackSnapshot.gamePlayDimension, null);
  assert.equal(fallbackSnapshot.gamePlays, null, '11/20 前 pagePath 無法查詢時不可改用不同維度補出不完整數字');
  assert.equal(fallbackSnapshot.plays, null, '單款次數無法查詢時不可顯示無法核對的總數');
  assert.equal(fallbackSnapshot.allGameStarts, 1234, '原始 GA4 全事件數保留供核對');

  const splitFetch = async (url, options) => {
    if (url === serviceAccount.token_uri) return { ok: true, json: async () => ({ access_token: 'mock-access-token' }) };
    const body = JSON.parse(options.body);
    if (body.dimensions?.[0]?.name === 'pagePath') {
      assert.deepEqual(body, createGamePlaysByPagePathReportRequest({ startDate: '2020-01-01', endDate: '2026-11-19' }));
      return { ok: true, json: async () => ({ rows: [
        { dimensionValues: [{ value: '/curling-duel/' }], metricValues: [{ value: '100' }] },
        { dimensionValues: [{ value: '/flip-match/' }], metricValues: [{ value: '200' }] },
      ] }) };
    }
    if (body.dimensions?.[0]?.name === 'customEvent:game_id') {
      assert.deepEqual(body, createGamePlaysReportRequest({ startDate: gameIdCutoverDate, endDate: 'today' }));
      return { ok: true, json: async () => ({ rows: [
        { dimensionValues: [{ value: 'curling-duel' }], metricValues: [{ value: '5' }] },
        { dimensionValues: [{ value: 'ice-duel' }], metricValues: [{ value: '19' }] },
        { dimensionValues: [{ value: 'flip-match' }], metricValues: [{ value: '7' }] },
      ] }) };
    }
    if (body.dimensionFilter) return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '1234' }] }] }) };
    return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '42' }] }] }) };
  };
  const splitSnapshot = await getAnalyticsSnapshot({ propertyId: '123456789', serviceAccount, fetchImpl: splitFetch, today: '2026-11-20' });
  assert.equal(splitSnapshot.gamePlayDimension, 'pagePath+game_id');
  assert.equal(splitSnapshot.gamePlays['curling-duel'], 124, '切日前頁面路徑與新舊 game_id 次數要加總');
  assert.equal(splitSnapshot.gamePlays['flip-match'], 207);
  assert.equal(splitSnapshot.plays, 331, '切日後頁尾總數要和各款遊戲的卡片次數加總一致');
  assert.equal(splitSnapshot.plays, Object.values(splitSnapshot.gamePlays).reduce((total, count) => total + count, 0));
  assert.equal(splitSnapshot.allGameStarts - splitSnapshot.plays, 903, '未歸屬至大廳遊戲的事件留作對帳');
  assert.equal(splitSnapshot.allGameStarts, 1234, '原始 GA4 全事件數保留供核對');

  const overcountFetch = async (url, options) => {
    if (url === serviceAccount.token_uri) return { ok: true, json: async () => ({ access_token: 'mock-access-token' }) };
    const body = JSON.parse(options.body);
    if (body.dimensions?.[0]?.name === 'pagePath') {
      return { ok: true, json: async () => ({ rows: [
        { dimensionValues: [{ value: '/flip-match/' }], metricValues: [{ value: '1300' }] },
      ] }) };
    }
    if (body.dimensionFilter) return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '1234' }] }] }) };
    return { ok: true, json: async () => ({ rows: [{ metricValues: [{ value: '42' }] }] }) };
  };
  const inconsistentSnapshot = await getAnalyticsSnapshot({ propertyId: '123456789', serviceAccount, fetchImpl: overcountFetch, today: '2026-11-19' });
  assert.equal(inconsistentSnapshot.gamePlays, null, '卡片加總高於 GA4 全事件數時要隱藏不一致數字');
  assert.equal(inconsistentSnapshot.plays, null);
  await assert.rejects(getAnalyticsCounts({ propertyId: 'G-PG79WZK8Y', serviceAccount, fetchImpl }), /numeric GA4 property ID/);
}

const port = 3187;
const child = spawn(process.execPath, ['server.js'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1' }, stdio: ['ignore', 'pipe', 'pipe'] });

function request(url) {
  return new Promise((resolve, reject) => {
    const request = http.get(url, (response) => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', (chunk) => { body += chunk; });
      response.on('end', () => resolve({ status: response.statusCode, body, type: response.headers['content-type'] || '' }));
    });
    request.on('error', reject);
  });
}

(async () => {
  try {
    await verifyGaVisitorCountApi();
    for (let attempt = 0; attempt < 20; attempt += 1) {
      try { await request(`http://127.0.0.1:${port}/health`); break; } catch { await new Promise((resolve) => setTimeout(resolve, 50)); }
    }
    const health = await request(`http://127.0.0.1:${port}/health`);
    assert.equal(health.status, 200);
    assert.equal(JSON.parse(health.body).service, 'game-lobby');
    const home = await request(`http://127.0.0.1:${port}/`);
    assert.equal(home.status, 200);
    assert.match(home.body, /遊戲小小島/);
    const servedConfig = await request(`http://127.0.0.1:${port}/config/games.json`);
    assert.equal(servedConfig.status, 200);
    assert.equal(JSON.parse(servedConfig.body).games.length, config.games.length);
    const missing = await request(`http://127.0.0.1:${port}/missing-file.txt`);
    assert.equal(missing.status, 404);
    console.log('game-lobby verify passed');
  } finally {
    child.kill();
  }
})().catch((error) => { console.error(error); child.kill(); process.exitCode = 1; });
