// Seed demo data for lumiwall (idempotent; safe to re-run).
// Usage: node scripts/seed-demo.mjs
// Requires: backend running (default http://127.0.0.1:8080), MySQL local, db lumiwall.
// 可通过环境变量适配本机 MySQL：LUMIWALL_MYSQL（mysql.exe 路径）、LUMIWALL_DB_HOST/PORT/USERNAME/PASSWORD/NAME。
// Demo artwork comes from local Wallpaper Engine workshop preview images (for local practice only).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync, spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = (process.env.LUMIWALL_API || 'http://127.0.0.1:8080/api').replace(/\/+$/, '');
const ORIGIN = new URL(BASE).origin;
const DB = {
  host: process.env.LUMIWALL_DB_HOST || '127.0.0.1',
  port: process.env.LUMIWALL_DB_PORT || '3306',
  user: process.env.LUMIWALL_DB_USERNAME || 'root',
  password: process.env.LUMIWALL_DB_PASSWORD ?? 'root',
  name: process.env.LUMIWALL_DB_NAME || 'lumiwall',
};
const MYSQL_CANDIDATES = [
  process.env.LUMIWALL_MYSQL,
  'mysql',
  'C:\\Program Files\\mysql-8.0.31-winx64\\bin\\mysql.exe',
  'C:\\Program Files\\MySQL\\MySQL Server 8.0\\bin\\mysql.exe',
  'C:\\Program Files\\MySQL\\MySQL Server 8.4\\bin\\mysql.exe',
  'C:\\xampp\\mysql\\bin\\mysql.exe',
].filter(Boolean);
const ASSET_DIR = path.join(__dirname, 'demo-assets');
const PREPARE_PS1 = path.join(__dirname, 'prepare-demo-assets.ps1');
const PASSWORD = '123456';

/** status omitted means approved. */
const ITEMS = [
  {
    slug: 'hutao-lantern-2025', workshopId: '3414302294', width: 3840, status: 'approved',
    title: '海灯映夜·胡桃', category: '节日', tags: ['国风', '节日', '夜景', '4K'],
    colors: ['#ff8a3d', '#ffd166', '#b12f2f', '#3a1c1c'],
    description: '灯火与烟花交织的海灯节夜空下，少女抬手比出胜利手势，暖金与朱红构成节日的底色。',
  },
  {
    slug: 'hutao-lantern-smile', workshopId: '3414373395', width: 2560, status: 'approved',
    title: '灯下笑颜·胡桃', category: '节日', tags: ['国风', '节日', '夜景', '暖金'],
    colors: ['#ffb347', '#ff7043', '#7a1f1f', '#ffe0b2'],
    description: '海灯节的暖光映在少女笑颜上，虚化的灯火让画面充满节庆氛围。',
  },
  {
    slug: 'cat-and-486', workshopId: '3363102712', width: 1920, status: 'approved',
    title: '温柔片刻·猫与少女', category: '动物', tags: ['ACG', '动物', '治愈', '插画'],
    colors: ['#8fb8c9', '#4f7cac', '#c9a7a0', '#2c3e50'],
    description: '灰蓝色的猫玩偶安静地窝在怀中，柔和色调记录下少女与猫咪的治愈瞬间。',
  },
  {
    slug: 'soyorin-love', workshopId: '3363273542', width: 1920, status: 'approved',
    title: '侧影·Soyorin', category: '极简主义', tags: ['ACG', '极简', '少女', '插画'],
    colors: ['#d9b38c', '#b98a6b', '#f3e3d3', '#8c6a5d'],
    description: '浅色背景与柔和光影勾勒出少女侧脸，极简构图让情绪自然浮现。',
  },
  {
    slug: 'anon-guitar', workshopId: '3507329166', width: 2560, status: 'approved',
    title: '舞台上的千早爱音', category: '动漫', tags: ['ACG', '少女', '音乐', '4K'],
    colors: ['#ff8fb3', '#ffd1dc', '#7b6cff', '#2b2d6e'],
    description: '粉发少女抱着吉他跃上舞台，粉色与蓝紫色光效交织出青春乐队的气息。',
  },
  {
    slug: 'soyo-spring', workshopId: '3533683422', width: 1920, status: 'approved',
    title: '花间絮语·Soyo', category: '自然风光', tags: ['自然', '花海', 'ACG', '4K'],
    colors: ['#7fb069', '#b7d7a8', '#e8f0d8', '#5b8c5a'],
    description: '春日的花枝与柔和日光包围着少女，浅绿与花瓣的淡粉像一首安静的小诗。',
  },
  {
    slug: 'hutao-window', workshopId: '3427824116', width: 1920, status: 'approved',
    title: '窗边夜色·胡桃', category: '动漫', tags: ['ACG', '夜景', '国风', '少女'],
    colors: ['#2c3e70', '#6a5acd', '#b39ddb', '#ffb6c1'],
    description: '夜色与灯火透过窗户洒进来，少女托腮坐在窗边，暖光与冷色夜景形成细腻对比。',
  },
  {
    slug: 'rem-pool-4k', workshopId: '3232532463', width: 3840, status: 'approved',
    title: '夏日泳池·蕾姆', category: '动漫', tags: ['ACG', '4K', '夏日', '蓝色'],
    colors: ['#1e90ff', '#00bfff', '#7fffd4', '#e0f7ff'],
    description: '阳光穿过清澈的水面，蓝色泳池与少女构成清凉明亮的夏日画面。',
  },
  {
    slug: 'mygo-music-player', workshopId: '3235968161', width: 1920, status: 'approved',
    title: '海边的MyGO!!!!!', category: '动漫', tags: ['ACG', '乐队', '海边', '4K'],
    colors: ['#5b8def', '#ff9eaa', '#ffd6a5', '#2e3a87'],
    description: '海风、夕阳与三位少女的背影，让这幅音乐播放器主题插画带着青春的余温。',
  },
  {
    slug: 'spring-river', workshopId: '3166087186', width: 2560, status: 'approved',
    title: '留在春天的人', category: '自然风光', tags: ['自然', '花海', '治愈', '4K'],
    colors: ['#4f8a5b', '#8fbf7a', '#ffd166', '#2f5d62'],
    description: '溪水边盛开的花朵与倒影，把春天最柔和的一刻定格在画面里。',
  },
  {
    slug: 'firefly-white-flowers', workshopId: '3174856311', width: 1920, status: 'approved',
    title: '萤火与白花', category: '极简主义', tags: ['ACG', '极简', '治愈', '白色'],
    colors: ['#f5f5f5', '#cfd8dc', '#b3cde0', '#8d99ae'],
    description: '白色花朵与银发少女在浅色背景中静静相依，留白带来干净轻盈的桌面氛围。',
  },
  {
    slug: 'ganyu-neon', workshopId: '3313801357', width: 2560, status: 'approved',
    title: '霓虹座舱·甘雨', category: '科技未来', tags: ['ACG', '科技', '4K', '蓝色'],
    colors: ['#00c2ff', '#1f6feb', '#a855f7', '#0f172a'],
    description: '蓝紫色霓虹与座舱设备环绕，充满未来感的场景衬托出角色的冷静气质。',
  },
  {
    slug: 'neon-firefly', workshopId: '3263498411', width: 1920, status: 'approved',
    title: '流光萤火', category: '科技未来', tags: ['科技', '蓝色', '夜景', '抽象'],
    colors: ['#00c6ff', '#0072ff', '#7afcff', '#1b1f3b'],
    description: '蓝色光带在暗色空间中流动，如同夏夜萤火，在屏幕里留下轻盈的光轨。',
  },
  {
    slug: 'shu-blue-mountains', workshopId: '3272028949', width: 1920, status: 'approved',
    title: '青岚花影·黍', category: '动漫', tags: ['ACG', '国风', '花海', '4K'],
    colors: ['#2a9d8f', '#7fd8c4', '#ffd166', '#264653'],
    description: '金色花穗与青蓝色衣袂在阳光下交织，国风色彩与细腻笔触相得益彰。',
  },
  {
    slug: 'odette-starlight', workshopId: '3778560160', width: 2560, status: 'approved',
    title: '星辰之约·奥黛塔', category: '抽象艺术', tags: ['抽象', '星空', '幻想', '4K'],
    colors: ['#6a5acd', '#8ec5ff', '#ffb3e6', '#1e1b4b'],
    description: '星光、花饰与梦幻蓝调交织成超现实画面，像一场发生在星海边缘的童话。',
  },
  {
    slug: 'perlica-rain', workshopId: '3862618416', width: 1920, status: 'approved',
    title: '佩丽卡雨夜', category: '动漫', tags: ['ACG', '夜景', '雨天', '蓝色'],
    colors: ['#4a5a7a', '#8fa3c7', '#c9d6e8', '#2b2f3a'],
    description: '雨夜的冷色街景中，少女伏在臂弯里静静凝望，细腻的光影营造出安静氛围。',
  },
  {
    slug: 'field-breeze', workshopId: '3043084196', width: 1920, status: 'approved',
    title: '原野上的风', category: '自然风光', tags: ['自然', '草原', '治愈', '插画'],
    colors: ['#9caf88', '#d4a373', '#e9edc9', '#4a5d23'],
    description: '金绿色的原野随风起伏，白发动漫少女站在暮色里，画面干净又有故事感。',
  },
  {
    slug: 'dusk-cloud-sea', workshopId: '1195626192', width: 1920, status: 'approved',
    title: '暮色云海', category: '城市建筑', tags: ['城市', '黄昏', '治愈', '插画'],
    colors: ['#ff9e5e', '#ffcf8a', '#7a6bc9', '#2c3e70'],
    description: '橘粉色的晚霞铺满云海，树影与远方城市的轮廓构成宁静黄昏。',
  },
  {
    slug: 'lycoris-street', workshopId: '2938505415', width: 1920, status: 'approved',
    title: '街角·泷奈', category: '城市建筑', tags: ['ACG', '城市', '街景', '动漫'],
    colors: ['#2f6690', '#7fb3d5', '#e5eef5', '#1c2b3a'],
    description: '街角的招牌与建筑线条衬托出角色回眸的一瞬，蓝白主色带来清爽的都市感。',
  },
  {
    slug: 'pending-starlight', workshopId: '3778560160', width: 1920, status: 'pending',
    title: '待审核·星海回响', category: '抽象艺术', tags: ['抽象', '星空', '紫色'],
    colors: ['#8e7cc3', '#b4a7e0', '#6a5acd'],
    description: '审核队列演示作品：星光与蓝色裙摆交织成的梦幻画面。',
  },
  {
    slug: 'pending-pool', workshopId: '3232532463', width: 1920, status: 'pending',
    title: '待审核·蓝色夏日', category: '动漫', tags: ['ACG', '蓝色', '夏日'],
    colors: ['#00bfff', '#1e90ff', '#7fffd4'],
    description: '审核队列演示作品：泳池边的清爽夏日光影。',
  },
  {
    slug: 'rejected-crop-test', workshopId: '3174856311', width: 1920, status: 'rejected',
    title: '未通过·构图测试', category: '动漫', tags: ['ACG', '极简', '少女'],
    colors: ['#f5f5f5', '#b3cde0', '#8d99ae'],
    description: '已被驳回的演示作品，用于展示驳回原因与修改重提流程。',
    reason: '画面主体不够清晰，请更换更合适的横版构图后重新提交。',
  },
  {
    slug: 'offline-night-test', workshopId: '3235968161', width: 1920, status: 'offline',
    title: '已下架·旧日海岸', category: '动漫', tags: ['ACG', '夜景', '海边'],
    colors: ['#5b8def', '#ff9eaa', '#2e3a87'],
    description: '曾通过审核后被管理员下架的作品，用于演示下架状态。',
    reason: '演示数据：模拟版权复核期间临时下架。',
  },
];

function sql(stmt) {
  const args = [
    `-h${DB.host}`, `-P${DB.port}`, `-u${DB.user}`,
    ...(DB.password ? [`-p${DB.password}`] : []),
    '--default-character-set=utf8mb4', DB.name, '-N', '-B', '-e', stmt,
  ];
  let lastError;
  for (const exe of MYSQL_CANDIDATES) {
    try {
      return execFileSync(exe, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
    } catch (err) {
      lastError = err;
      if (err && err.code === 'ENOENT') { lastError = new Error(`找不到 ${exe}`); continue; }
      break;
    }
  }
  throw new Error(
    '无法通过 mysql 命令行把 admin 提升为管理员：' + (lastError?.stderr?.toString().trim() || lastError?.message || 'unknown') +
    '\n请设置环境变量 LUMIWALL_MYSQL 指向 mysql.exe，并设置 LUMIWALL_DB_USERNAME / LUMIWALL_DB_PASSWORD；' +
    '\n或在 Navicat 中执行：UPDATE app_user SET role=\'admin\', status=\'active\' WHERE username=\'admin\'; 然后重新运行本脚本。'
  );
}

async function api(method, urlPath, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(BASE + urlPath, { method, headers, body: payload });
  } catch (err) {
    throw new Error(`Cannot reach backend at ${BASE + urlPath}: ${err.message}`);
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { code: res.status, message: text.slice(0, 200) }; }
  return { http: res.status, ...json };
}

function ok(r, label) {
  if (r.code !== 200) throw new Error(`${label} failed: code=${r.code} message=${r.message || ''}`);
  return r.data;
}

function formFor(item, filePath) {
  const meta = {
    title: item.title,
    description: item.description,
    categoryId: item.categoryId,
    tags: item.tags,
    colors: item.colors,
    declared: true,
  };
  const form = new FormData();
  form.append('file', new Blob([fs.readFileSync(filePath)], { type: 'image/jpeg' }), item.slug + '.jpg');
  form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  return form;
}

async function ensureAccount(username, nickname, email, role = 'user') {
  const reg = await api('post', '/auth/register', { body: { username, nickname, email, password: PASSWORD } });
  if (reg.code !== 200 && reg.code !== 409) throw new Error(`register ${username} failed: ${reg.code} ${reg.message || ''}`);
  if (role === 'admin') sql("UPDATE app_user SET role='admin', status='active' WHERE username='admin'");
  const login = await api('post', '/auth/login', { body: { username, password: PASSWORD } });
  const data = ok(login, `login ${username}`);
  if (role === 'admin' && data.user.role !== 'admin') throw new Error('admin account does not have admin role');
  return data;
}

async function main() {
  // 1. Local demo images (crop square previews to 16:9 landscape, resize to target widths)
  const missing = ITEMS.filter(it => !fs.existsSync(path.join(ASSET_DIR, it.slug + '.jpg')));
  if (missing.length) {
    console.log(`Preparing ${missing.length} demo images...`);
    const prep = spawnSync('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', PREPARE_PS1], { stdio: 'inherit' });
    if (prep.status !== 0) throw new Error('prepare-demo-assets.ps1 failed');
  }
  for (const it of ITEMS) {
    const f = path.join(ASSET_DIR, it.slug + '.jpg');
    if (!fs.existsSync(f)) throw new Error('Missing demo asset: ' + f);
  }

  // 2. Accounts
  const admin = await ensureAccount('admin', '平台管理员', 'admin@lumiwall.local', 'admin');
  const creator = await ensureAccount('creator', 'lumiwall 创作者', 'creator@lumiwall.local');
  const starlight = await ensureAccount('starlight', '星野画廊', 'starlight@lumiwall.local');
  const nightowl = await ensureAccount('nightowl', '夜航星', 'nightowl@lumiwall.local');
  const mintgreen = await ensureAccount('mintgreen', '青柠汽水', 'mintgreen@lumiwall.local');
  const adminToken = admin.token;
  const creatorToken = creator.token;
  const viewers = [creator, starlight, nightowl, mintgreen];
  console.log('Accounts ready: admin, creator, starlight, nightowl, mintgreen (password 123456)');

  // 3. Required categories (create any that are missing)
  let cats = ok(await api('get', '/admin/categories', { token: adminToken }), 'admin list categories');
  const neededCats = ['自然风光', '城市建筑', '极简主义', '科技未来', '抽象艺术', '动漫', '节日', '动物'];
  for (const name of neededCats) {
    if (!cats.some(c => c.name === name)) {
      ok(await api('post', '/admin/categories', { token: adminToken, body: { name } }), `create category ${name}`);
    }
  }
  cats = ok(await api('get', '/admin/categories', { token: adminToken }), 'admin list categories (after ensure)');
  const catIdByName = new Map(cats.map(c => [c.name, c.id]));
  for (const name of neededCats) if (!catIdByName.has(name)) throw new Error('Missing category: ' + name);

  // 4. Remove previous demo wallpapers (and their uploads / interactions / audit rows) so reruns are clean
  const existing = ok(await api('get', '/admin/wallpapers', { token: adminToken }), 'admin list wallpapers');
  const demoTitles = new Set(ITEMS.map(it => it.title));
  let removed = 0;
  for (const w of existing) {
    if (demoTitles.has(w.title)) {
      ok(await api('delete', `/admin/wallpapers/${w.id}`, { token: adminToken }), `delete old demo wallpaper ${w.title}`);
      removed++;
    }
  }
  console.log(`Removed ${removed} previous demo wallpaper(s).`);

  // 5. Upload + audit
  const idsBySlug = {};
  const statusCounts = { approved: 0, pending: 0, rejected: 0, offline: 0 };
  for (const item of ITEMS) {
    item.categoryId = catIdByName.get(item.category);
    const filePath = path.join(ASSET_DIR, item.slug + '.jpg');
    const uploaded = ok(await api('post', '/wallpapers', { token: creatorToken, form: formFor(item, filePath) }), `upload ${item.slug}`);
    if (uploaded.status !== 'pending') throw new Error(`New upload ${item.slug} should be pending, got ${uploaded.status}`);
    idsBySlug[item.slug] = uploaded.id;
    if (item.status === 'pending') {
      statusCounts.pending++;
      continue;
    }
    if (item.status === 'rejected') {
      const r = ok(await api('put', `/admin/wallpapers/${uploaded.id}/audit`, {
        token: adminToken, body: { status: 'rejected', reason: item.reason },
      }), `reject ${item.slug}`);
      if (r.status !== 'rejected') throw new Error(`${item.slug} was not rejected`);
      statusCounts.rejected++;
      continue;
    }
    // approved and offline both pass audit first
    const r = ok(await api('put', `/admin/wallpapers/${uploaded.id}/audit`, {
      token: adminToken, body: { status: 'approved', reason: '' },
    }), `approve ${item.slug}`);
    if (r.status !== 'approved') throw new Error(`${item.slug} was not approved`);
    if (item.status === 'offline') {
      const off = ok(await api('put', `/admin/wallpapers/${uploaded.id}`, {
        token: adminToken, body: { status: 'offline', reason: item.reason },
      }), `offline ${item.slug}`);
      if (off.status !== 'offline') throw new Error(`${item.slug} was not taken offline`);
      statusCounts.offline++;
    } else {
      statusCounts.approved++;
    }
  }
  console.log('Wallpapers uploaded:', JSON.stringify(statusCounts));

  // 6. Demo interactions: favorites + downloads
  const approvedSlugs = ITEMS.filter(it => it.status === 'approved').map(it => it.slug);
  let favoriteActions = 0;
  let downloadActions = 0;
  for (let i = 0; i < approvedSlugs.length; i++) {
    const id = idsBySlug[approvedSlugs[i]];
    const favCount = i < 8 ? 4 : i < 14 ? 3 : 2;
    for (let j = 0; j < favCount; j++) {
      ok(await api('post', `/wallpapers/${id}/favorite`, { token: viewers[j].token }), `favorite ${approvedSlugs[i]}`);
      favoriteActions++;
    }
    const dlCount = i < 4 ? 4 : i < 10 ? 2 : 1;
    for (let j = 0; j < dlCount; j++) {
      ok(await api('post', `/wallpapers/${id}/download`, { token: viewers[j].token }), `download ${approvedSlugs[i]}`);
      downloadActions++;
    }
  }
  console.log(`Interactions: ${favoriteActions} favorites, ${downloadActions} downloads`);

  // 7. Demo reports: two pending + one already handled (ignored, no offline)
  ok(await api('post', `/wallpapers/${idsBySlug['shu-blue-mountains']}/report`, {
    token: nightowl.token, body: { reason: '疑似侵权', description: '演示数据：请管理员核对作品授权说明。' },
  }), 'report shu-blue-mountains');
  ok(await api('post', `/wallpapers/${idsBySlug['perlica-rain']}/report`, {
    token: mintgreen.token, body: { reason: '其他', description: '演示数据：画面内容需要复核。' },
  }), 'report perlica-rain');
  ok(await api('post', `/wallpapers/${idsBySlug['dusk-cloud-sea']}/report`, {
    token: starlight.token, body: { reason: '内容不符', description: '演示数据：画面与分类描述不一致。' },
  }), 'report dusk-cloud-sea');
  const adminReports = ok(await api('get', '/admin/reports', { token: adminToken }), 'admin list reports');
  const handledTarget = adminReports.find(r => r.wallpaperId === idsBySlug['dusk-cloud-sea'] && r.userId === starlight.user.id && r.status === 'pending');
  if (!handledTarget) throw new Error('Cannot find pending demo report to handle');
  const handled = ok(await api('put', `/admin/reports/${handledTarget.id}`, {
    token: adminToken, body: { status: 'ignored', remark: '演示数据：已核对，无需处理。' },
  }), 'handle demo report');
  if (handled.status !== 'ignored') throw new Error('Demo report was not marked ignored');

  // 8. Verification
  const publicList = ok(await api('get', '/wallpapers'), 'public list');
  const demoPublic = publicList.items.filter(w => demoTitles.has(w.title));
  if (demoPublic.length !== statusCounts.approved) throw new Error(`Public demo count ${demoPublic.length} != approved ${statusCounts.approved}`);
  if (!Array.isArray(publicList.categories) || publicList.categories.length < 8) throw new Error('Public categories missing');
  const demoStatus = (item) => item.status || 'approved';
  for (const it of ITEMS) {
    const isPublic = demoPublic.some(w => w.title === it.title);
    if ((demoStatus(it) === 'approved') !== isPublic) throw new Error(`Visibility mismatch for ${it.slug}`);
  }
  const adminAll = ok(await api('get', '/admin/wallpapers', { token: adminToken }), 'admin list wallpapers');
  const adminDemo = adminAll.filter(w => demoTitles.has(w.title));
  if (adminDemo.length !== ITEMS.length) throw new Error(`Admin demo count ${adminDemo.length} != ${ITEMS.length}`);
  for (const it of ITEMS) {
    const w = adminDemo.find(x => x.title === it.title);
    if (!w || w.status !== demoStatus(it)) throw new Error(`Admin status mismatch for ${it.slug}: ${w?.status}`);
  }
  // Every uploaded image should be reachable and be a real JPEG
  for (const w of adminDemo) {
    const res = await fetch(ORIGIN + w.cover);
    const buf = await res.arrayBuffer();
    if (res.status !== 200 || buf.byteLength < 10000) throw new Error(`Image not reachable: ${w.title} (${res.status}, ${buf.byteLength} bytes)`);
  }
  const dash = ok(await api('get', '/admin/dashboard', { token: adminToken }), 'admin dashboard');
  const reports = ok(await api('get', '/admin/reports', { token: adminToken }), 'admin list reports');
  const audits = ok(await api('get', '/admin/audits', { token: adminToken }), 'admin audits');
  const works = ok(await api('get', '/user/works', { token: creatorToken }), 'creator works');
  const favs = ok(await api('get', '/user/favorites', { token: creatorToken }), 'creator favorites');
  const dls = ok(await api('get', '/user/downloads', { token: creatorToken }), 'creator downloads');
  const demoWorks = works.filter(w => demoTitles.has(w.title));
  if (demoWorks.length !== ITEMS.length) throw new Error(`Creator works demo count ${demoWorks.length} != ${ITEMS.length}`);
  if (favs.filter(x => demoTitles.has(x.wallpaper?.title)).length !== approvedSlugs.length) throw new Error('Creator favorite demo count unexpected');
  if (dls.filter(x => demoTitles.has(x.wallpaper?.title)).length !== approvedSlugs.length) throw new Error('Creator download demo count unexpected');
  if (dash.approvedCount < statusCounts.approved || dash.pendingCount < statusCounts.pending || dash.rejectedCount < statusCounts.rejected || dash.offlineCount < statusCounts.offline) {
    throw new Error('Dashboard wallpaper counts do not match seeded demo counts: ' + JSON.stringify(dash));
  }
  if (dash.reportPendingCount < 2) throw new Error('Expected at least 2 pending reports');
  if (reports.filter(r => r.status === 'pending').length < 2) throw new Error('Pending reports missing');
  const auditedCount = statusCounts.approved + statusCounts.offline + statusCounts.rejected;
  if (audits.length < auditedCount) throw new Error('Audit logs missing');

  console.log('\nDEMO DATA READY');
  console.log(JSON.stringify({
    wallpapers: { ...statusCounts, total: ITEMS.length },
    favoritesAdded: favoriteActions,
    downloadsAdded: downloadActions,
    reports: { pending: reports.filter(r => r.status === 'pending').length, handled: reports.filter(r => r.status !== 'pending').length },
    dashboard: dash,
    creatorWorks: demoWorks.length,
    creatorFavoriteRows: favs.length,
    creatorDownloadRows: dls.length,
    publicCategories: publicList.categories.length,
    publicTags: publicList.tags.length,
    accounts: [
      'admin / 123456 (管理员)',
      'creator / 123456 (创作者，全部演示作品的作者)',
      'starlight / 123456 (演示用户)',
      'nightowl / 123456 (演示用户)',
      'mintgreen / 123456 (演示用户)',
    ],
    next: '打开前端 http://127.0.0.1:5173 ，用 creator 或 admin 登录查看演示数据',
  }, null, 2));
}

main().catch(err => {
  console.error('\nSEED FAILED: ' + err.message);
  process.exit(1);
});
