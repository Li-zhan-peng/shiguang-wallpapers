// Full API smoke test for lumiwall-backend.
// Usage: node scripts/api-smoke.mjs [landscapeJpg] [squareJpg]
// Requires the server on http://127.0.0.1:8080 and local MySQL (root/root, db lumiwall).
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const BASE = 'http://127.0.0.1:8080/api';
const ORIGIN = 'http://127.0.0.1:8080';
const MYSQL = 'C:\\Program Files\\mysql-8.0.31-winx64\\bin\\mysql.exe';
const LANDSCAPE = process.argv[2] || 'D:\\AIwork\\deepseek\\smoke-wall.jpg';
const SQUARE = process.argv[3] || 'D:\\steam\\steamapps\\workshop\\content\\431960\\2247279526\\preview.jpg';

let passed = 0;
function ok(cond, name, extra) {
  if (!cond) {
    console.error(`FAIL [${passed + 1}] ${name}`, extra === undefined ? '' : JSON.stringify(extra).slice(0, 800));
    process.exit(1);
  }
  passed++;
  console.log(`ok ${String(passed).padStart(3, '0')} - ${name}`);
}

async function raw(method, path, { token, body, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = 'Bearer ' + token;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(BASE + path, { method, headers, body: payload });
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { code: res.status, raw: text.slice(0, 200) }; }
  return { http: res.status, ...json };
}

async function expect(name, method, path, opts, code = 200) {
  const r = await raw(method, path, opts);
  ok(r.code === code, `${name} (code=${r.code}${r.message ? ', ' + r.message : ''})`, r);
  return r.data;
}

function sql(stmt) {
  return execFileSync(MYSQL, ['-uroot', '-proot', '--default-character-set=utf8mb4', 'lumiwall', '-N', '-B', '-e', stmt], {
    encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
}

function multipart(meta, filePath, type = 'image/jpeg', filename = 'wallpaper.jpg') {
  const form = new FormData();
  if (filePath) form.append('file', new Blob([fs.readFileSync(filePath)], { type }), filename);
  form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));
  return form;
}

async function loginOrRegister(username, nickname, email, password) {
  let r = await raw('post', '/auth/register', { body: { username, nickname, email, password } });
  ok(r.code === 200 || r.code === 409, `register ${username} (new or exists)`, r);
  const login = await raw('post', '/auth/login', { body: { username, password } });
  ok(login.code === 200 && login.data.token, `login ${username}`, login);
  return login.data;
}

// ---------- 1. accounts ----------
const adminLogin = await loginOrRegister('admin', '平台管理员', 'admin@lumiwall.local', '123456');
sql("UPDATE app_user SET role='admin', status='active' WHERE username='admin'");
sql("DELETE FROM app_user WHERE username IN ('smoke_pwd','smoke_user2')");
// clean leftovers from a previous interrupted smoke run (only test-titled rows)
const oldUrls = sql("SELECT original FROM wallpaper WHERE title IN ('冒烟测试作品','方图测试','坏文件测试','未声明版权测试','管理员不应能投稿')").split(/\r?\n/).filter(Boolean);
for (const u of oldUrls) {
  const f = 'D:\\study\\lumiwall-uploads\\' + u.split('/').pop();
  if (fs.existsSync(f)) fs.unlinkSync(f);
}
sql("DELETE FROM wallpaper WHERE title IN ('冒烟测试作品','方图测试','坏文件测试','未声明版权测试','管理员不应能投稿')");
sql("DELETE FROM tag WHERE name IN ('冒烟自动标签','冒烟临时标签','冒烟临时标签-改')");
sql("DELETE FROM category WHERE name LIKE '冒烟分类%'");
const admin = await expect('admin re-login after promotion', 'post', '/auth/login', { body: { username: 'admin', password: '123456' } });
ok(admin.user.role === 'admin', 'admin role in login response');
const adminToken = admin.token;

await raw('post', '/auth/register', { body: { username: 'creator', nickname: '创作者', email: 'creator@lumiwall.local', password: '123456' } });
const creator = await expect('creator login', 'post', '/auth/login', { body: { username: 'creator', password: '123456' } });
ok(creator.user.role === 'user', 'creator is normal user');
const creatorToken = creator.token;
const creatorId = creator.user.id;

const dup = await raw('post', '/auth/register', { body: { username: 'creator', nickname: 'dup', email: 'dup_creator@lumiwall.local', password: '123456' } });
ok(dup.code === 409, 'duplicate username rejected 409', dup);
const badLogin = await raw('post', '/auth/login', { body: { username: 'creator', password: 'wrong-password' } });
ok(badLogin.code === 401, 'wrong password rejected 401', badLogin);

// temp user for password test
const pwdUser = await expect('register temp password user', 'post', '/auth/register', { body: { username: 'smoke_pwd', nickname: '改密测试', email: 'smoke_pwd@lumiwall.local', password: 'OldPass123' } });
const pwdLogin = await expect('temp user login old password', 'post', '/auth/login', { body: { username: 'smoke_pwd', password: 'OldPass123' } });
await expect('change password', 'put', '/user/password', { token: pwdLogin.token, body: { oldPassword: 'OldPass123', newPassword: 'NewPass123', confirm: 'NewPass123' } });
const oldPwd = await raw('post', '/auth/login', { body: { username: 'smoke_pwd', password: 'OldPass123' } });
ok(oldPwd.code === 401, 'old password no longer works', oldPwd);
await expect('temp user login new password', 'post', '/auth/login', { body: { username: 'smoke_pwd', password: 'NewPass123' } });

const me = await expect('auth/me', 'get', '/auth/me', { token: creatorToken });
ok(me.username === 'creator', 'auth/me returns creator');
const profile = await expect('update profile', 'put', '/user/profile', { token: creatorToken, body: { nickname: 'lumiwall 创作者', email: 'creator@lumiwall.local', bio: '喜欢把光与色装进桌面。', color: '#258b83' } });
ok(profile.nickname === 'lumiwall 创作者', 'profile nickname updated');
const badProfile = await raw('put', '/user/profile', { token: creatorToken, body: { nickname: 'x', email: 'not-an-email', bio: 'x', color: '#fff' } });
ok(badProfile.code === 400, 'invalid profile email rejected 400', badProfile);

// ---------- 2. admin permission guards ----------
await expect('no token rejected 401', 'get', '/user/works', {}, 401);
await expect('normal user blocked from admin 403', 'get', '/admin/dashboard', { token: creatorToken }, 403);
const adminUpload = await raw('post', '/wallpapers', { token: adminToken, form: multipart({ title: '管理员不应能投稿', declared: true }, LANDSCAPE) });
ok(adminUpload.code === 403, 'admin cannot upload wallpaper (403)', adminUpload);

// ---------- 3. categories & tags CRUD ----------
let cats = await expect('admin list categories', 'get', '/admin/categories', { token: adminToken });
let tags = await expect('admin list tags', 'get', '/admin/tags', { token: adminToken });
ok(Array.isArray(cats) && cats.length >= 8, 'at least 8 categories exist', { count: cats?.length });
ok(Array.isArray(tags) && tags.length >= 7, 'at least 7 tags exist', { count: tags?.length });
const cityCategory = cats.find(c => c.name === '城市建筑') || cats[0];

const tmpCat = await expect('create category', 'post', '/admin/categories', { token: adminToken, body: { name: '冒烟分类' } });
const tmpCat2 = await expect('update category', 'put', '/admin/categories/' + tmpCat.id, { token: adminToken, body: { name: '冒烟分类-改' } });
ok(tmpCat2.name === '冒烟分类-改', 'category rename persisted');
const dupCat = await raw('post', '/admin/categories', { token: adminToken, body: { name: '冒烟分类-改' } });
ok(dupCat.code === 409, 'duplicate category rejected 409', dupCat);

const tmpTag = await expect('create tag', 'post', '/admin/tags', { token: adminToken, body: { name: '冒烟临时标签' } });
const tmpTag2 = await expect('update tag', 'put', '/admin/tags/' + tmpTag.id, { token: adminToken, body: { name: '冒烟临时标签-改' } });
ok(tmpTag2.name === '冒烟临时标签-改', 'tag rename persisted');
await expect('delete unused tag', 'delete', '/admin/tags/' + tmpTag.id, { token: adminToken });

// ---------- 4. upload validation + create ----------
const badType = await raw('post', '/wallpapers', { token: creatorToken, form: multipart({ title: '坏文件测试', declared: true }, LANDSCAPE, 'text/plain', 'fake.jpg') });
ok(badType.code === 400 || badType.code === 500, 'text file disguised as jpg rejected', badType);
const square = await raw('post', '/wallpapers', { token: creatorToken, form: multipart({ title: '方图测试', declared: true }, SQUARE, 'image/jpeg', 'square.jpg') });
ok(square.code === 400, 'non-landscape image rejected 400', square);
const noDeclare = await raw('post', '/wallpapers', { token: creatorToken, form: multipart({ title: '未声明版权测试', declared: false }, LANDSCAPE) });
ok(noDeclare.code === 400, 'declared=false rejected 400', noDeclare);
const noTitle = await raw('post', '/wallpapers', { token: creatorToken, form: multipart({ title: '', declared: true }, LANDSCAPE) });
ok(noTitle.code === 400, 'empty title rejected 400', noTitle);

const meta = {
  title: '冒烟测试作品', description: '自动化冒烟测试，验证上传、审核、收藏、下载、举报与清理流程。',
  categoryId: tmpCat.id, tags: ['夜景', '城市', '冒烟自动标签'], colors: ['#123456', '#abcdef'], declared: true,
};
const wp = await expect('creator upload wallpaper', 'post', '/wallpapers', { token: creatorToken, form: multipart(meta, LANDSCAPE) });
ok(wp.status === 'pending', 'new wallpaper is pending', wp);
ok(wp.width === 1024 && wp.height === 576, 'dimensions read from image', { w: wp.width, h: wp.height });
ok(wp.categoryName === tmpCat2.name, 'categoryName mapped', wp.categoryName);
ok(Array.isArray(wp.tags) && wp.tags.includes('冒烟自动标签') && wp.tags.includes('夜景'), 'tags attached incl auto-created', wp.tags);
ok(wp.fileFormat && /jpe?g/i.test(wp.fileFormat), 'jpg detected', wp.fileFormat);
ok(typeof wp.cover === 'string' && wp.cover.startsWith('/api/uploads/'), 'cover URL stored', wp.cover);
ok(wp.original === wp.cover, 'original URL equals cover URL');
const wpId = wp.id;

const pendingList = await expect('public list hides pending', 'get', '/wallpapers');
ok(!pendingList.items.some(x => x.id === wpId), 'pending not in public list');
const hiddenDetail = await raw('get', '/wallpapers/' + wpId);
ok(hiddenDetail.code === 404, 'anonymous cannot view pending detail', hiddenDetail);
const authorDetail = await expect('author can view pending detail', 'get', '/wallpapers/' + wpId, { token: creatorToken });
ok(authorDetail.id === wpId, 'author detail ok');
const adminDetail = await expect('admin can view pending detail', 'get', '/wallpapers/' + wpId, { token: adminToken });
ok(adminDetail.id === wpId, 'admin detail ok');

// cannot delete referenced category / tag
const delCatBusy = await raw('delete', '/admin/categories/' + tmpCat.id, { token: adminToken });
ok(delCatBusy.code === 409, 'referenced category cannot be deleted', delCatBusy);
const autoTag = (await expect('admin list tags after upload', 'get', '/admin/tags', { token: adminToken })).find(t => t.name === '冒烟自动标签');
ok(!!autoTag, 'auto-created tag exists');
const delTagBusy = await raw('delete', '/admin/tags/' + autoTag.id, { token: adminToken });
ok(delTagBusy.code === 409, 'referenced tag cannot be deleted', delTagBusy);

// ---------- 5. admin review ----------
const reviews = await expect('admin reviews includes pending', 'get', '/admin/reviews', { token: adminToken });
ok(reviews.some(x => x.id === wpId), 'pending wallpaper in reviews');
const rejectNoReason = await raw('put', '/admin/wallpapers/' + wpId + '/audit', { token: adminToken, body: { status: 'rejected', reason: '' } });
ok(rejectNoReason.code === 400, 'reject without reason rejected 400', rejectNoReason);
const approved = await expect('admin approves wallpaper', 'put', '/admin/wallpapers/' + wpId + '/audit', { token: adminToken, body: { status: 'approved', reason: '' } });
ok(approved.status === 'approved' && approved.auditorName === '平台管理员' && approved.auditTime, 'audit fields populated', approved);
const reAudit = await raw('put', '/admin/wallpapers/' + wpId + '/audit', { token: adminToken, body: { status: 'rejected', reason: 'x' } });
ok(reAudit.code === 409, 'non-pending cannot be audited again', reAudit);

// ---------- 6. public list / filters ----------
const listed = await expect('public list contains approved', 'get', '/wallpapers');
ok(listed.items.some(x => x.id === wpId), 'approved wallpaper visible publicly');
ok(Array.isArray(listed.categories) && Array.isArray(listed.tags), 'list returns categories and tags');
const filtered = await expect('search/filter wallpaper', 'get', '/wallpapers?q=' + encodeURIComponent('冒烟') + '&category=' + tmpCat.id + '&tags=' + encodeURIComponent('夜景') + '&resolution=1024&sort=latest');
ok(filtered.items.length === 1 && filtered.items[0].id === wpId, 'filter returns the test wallpaper', filtered.items?.map(x => x.id));
const noMatch = await expect('filter no match', 'get', '/wallpapers?q=' + encodeURIComponent('不存在的关键词xyz'));
ok(noMatch.items.length === 0, 'non-matching query returns empty list');
const pubDetail = await expect('public detail', 'get', '/wallpapers/' + wpId);
ok(pubDetail.id === wpId && pubDetail.status === 'approved', 'public detail ok');

// ---------- 7. favorite / download / report ----------
const fav1 = await expect('favorite', 'post', '/wallpapers/' + wpId + '/favorite', { token: creatorToken });
ok(fav1 === true, 'favorite returns true');
await expect('favorite idempotent', 'post', '/wallpapers/' + wpId + '/favorite', { token: creatorToken });
const d1 = await expect('detail count after favorite', 'get', '/wallpapers/' + wpId, { token: creatorToken });
ok(d1.favoriteCount === 1, 'favoriteCount is 1 after duplicate favorite', d1.favoriteCount);
const favs = await expect('my favorites', 'get', '/user/favorites', { token: creatorToken });
ok(favs.some(x => x.wallpaper.id === wpId), 'favorite record returned with wallpaper', favs);
await expect('unfavorite', 'delete', '/wallpapers/' + wpId + '/favorite', { token: creatorToken });
const d2 = await expect('detail count after unfavorite', 'get', '/wallpapers/' + wpId);
ok(d2.favoriteCount === 0, 'favoriteCount back to 0', d2.favoriteCount);
await expect('favorite again for demo state', 'post', '/wallpapers/' + wpId + '/favorite', { token: creatorToken });

const dl = await expect('download', 'post', '/wallpapers/' + wpId + '/download', { token: creatorToken });
ok(dl && typeof dl.url === 'string' && dl.url.length > 0, 'download returns url', dl);
const fileRes = await fetch(ORIGIN + dl.url);
ok(fileRes.status === 200 && (await fileRes.arrayBuffer()).byteLength > 1000, 'download url serves real image bytes', { status: fileRes.status });
const d3 = await expect('detail count after download', 'get', '/wallpapers/' + wpId, { token: creatorToken });
ok(d3.downloadCount === 1 && d3.favoriteCount === 1, 'counters incremented', { dl: d3.downloadCount, fav: d3.favoriteCount });
const downloads = await expect('my downloads', 'get', '/user/downloads', { token: creatorToken });
ok(downloads.some(x => x.wallpaper.id === wpId), 'download record returned with wallpaper', downloads);

const rep = await expect('report wallpaper', 'post', '/wallpapers/' + wpId + '/report', { token: creatorToken, body: { reason: '版权风险', description: '冒烟测试举报内容' } });
ok(rep === true, 'report returns true');
const repDup = await raw('post', '/wallpapers/' + wpId + '/report', { token: creatorToken, body: { reason: '版权风险', description: '重复' } });
ok(repDup.code === 409, 'duplicate pending report rejected 409', repDup);
const reports = await expect('admin list reports', 'get', '/admin/reports', { token: adminToken });
const report = reports.find(x => x.wallpaperId === wpId && x.status === 'pending');
ok(!!report, 'pending report listed');
const handled = await expect('handle report with offline', 'put', '/admin/reports/' + report.id, { token: adminToken, body: { status: 'processed', remark: '已核实，先下架', offline: true } });
ok(handled.status === 'processed' && handled.handledBy === admin.user.id && handled.handledAt, 'report marked processed', handled);
const afterOffline = await expect('detail after report offline', 'get', '/wallpapers/' + wpId, { token: adminToken });
ok(afterOffline.status === 'offline' && afterOffline.offlineReason === '已核实，先下架', 'wallpaper taken offline with reason', afterOffline);
const listed2 = await expect('public list hides offline', 'get', '/wallpapers');
ok(!listed2.items.some(x => x.id === wpId), 'offline wallpaper hidden from public list');
const restored = await expect('admin restores wallpaper', 'put', '/admin/wallpapers/' + wpId, { token: adminToken, body: { status: 'approved' } });
ok(restored.status === 'approved', 'wallpaper restored to approved', restored.status);
await expect('admin offline wallpaper', 'put', '/admin/wallpapers/' + wpId, { token: adminToken, body: { status: 'offline', reason: '冒烟下架测试' } });
await expect('admin restore again', 'put', '/admin/wallpapers/' + wpId, { token: adminToken, body: { status: 'approved' } });

// ---------- 8. admin statistics/users/audits ----------
const dash = await expect('admin dashboard', 'get', '/admin/dashboard', { token: adminToken });
ok(typeof dash === 'object' && dash.userCount >= 3 && dash.wallpaperCount >= 1 && dash.downloadTotal >= 1 && dash.approvedCount >= 1, 'dashboard counters populated', dash);
const allWp = await expect('admin list wallpapers', 'get', '/admin/wallpapers', { token: adminToken });
ok(allWp.some(x => x.id === wpId), 'admin wallpaper list includes test item');
const audits = await expect('admin audits', 'get', '/admin/audits', { token: adminToken });
ok(audits.some(x => x.wallpaperId === wpId && x.status === 'approved'), 'audit log written');
const users = await expect('admin users', 'get', '/admin/users', { token: adminToken });
ok(users.some(u => u.username === 'creator') && users.some(u => u.username === 'admin'), 'admin users list includes accounts');
ok(users.every(u => !('password' in u)), 'user list hides password hashes');

const newUser = await expect('admin creates user', 'post', '/admin/users', { token: adminToken, body: { username: 'smoke_user2', nickname: '后台新建用户', email: 'smoke_user2@lumiwall.local', password: 'Test@123456' } });
const disabled = await expect('admin disables user', 'put', '/admin/users/' + newUser.id, { token: adminToken, body: { nickname: newUser.nickname, email: newUser.email, status: 'disabled' } });
ok(disabled.status === 'disabled', 'user disabled', disabled.status);
const disabledLogin = await raw('post', '/auth/login', { body: { username: 'smoke_user2', password: 'Test@123456' } });
ok(disabledLogin.code === 403, 'disabled user cannot login (403)', disabledLogin);
await expect('admin enables user', 'put', '/admin/users/' + newUser.id, { token: adminToken, body: { nickname: newUser.nickname, email: newUser.email, status: 'active' } });
await expect('admin resets password', 'put', '/admin/users/' + newUser.id, { token: adminToken, body: { resetPassword: 'Reset@123456' } });
await expect('login with admin-reset password', 'post', '/auth/login', { body: { username: 'smoke_user2', password: 'Reset@123456' } });
await expect('admin deletes unused user', 'delete', '/admin/users/' + newUser.id, { token: adminToken });
const selfDel = await raw('delete', '/admin/users/' + admin.user.id, { token: adminToken });
ok(selfDel.code === 409, 'admin self-delete protected', selfDel);

// ---------- 9. AI heuristics ----------
const aiSearch = await expect('ai search heuristic', 'post', '/ai/search', { body: { query: '蓝色 夜景 4K' } });
ok(aiSearch && typeof aiSearch === 'object' && ('color' in aiSearch) && ('keywords' in aiSearch), 'ai search returns parsed fields', aiSearch);
const aiTag = await expect('ai tag wallpaper heuristic', 'post', '/ai/tag-wallpaper', { token: creatorToken, form: multipart({ name: 'blue-night-city-4k.jpg', categoryId: cityCategory.id, tags: [], width: 1920, height: 1080 }, null) });
ok(aiTag && aiTag.title && Array.isArray(aiTag.tags) && aiTag.tags.length > 0, 'ai tag returns title/tags', aiTag);

// ---------- 10. cleanup smoke artifacts ----------
const originalUrl = dl.url;
await expect('admin deletes test wallpaper', 'delete', '/admin/wallpapers/' + wpId, { token: adminToken });
const goneFile = await fetch(ORIGIN + originalUrl);
ok(goneFile.status !== 200, 'wallpaper file removed from disk', { status: goneFile.status });
const creatorWorks = await expect('creator works after cleanup', 'get', '/user/works', { token: creatorToken });
ok(!creatorWorks.some(x => x.id === wpId), 'works list no longer contains test wallpaper');
const autoTag2 = (await expect('admin list tags for cleanup', 'get', '/admin/tags', { token: adminToken })).find(t => t.name === '冒烟自动标签');
if (autoTag2) await expect('delete auto tag after cleanup', 'delete', '/admin/tags/' + autoTag2.id, { token: adminToken });
await expect('delete temp category after cleanup', 'delete', '/admin/categories/' + tmpCat.id, { token: adminToken });
const allUsers = await expect('admin list users for cleanup', 'get', '/admin/users', { token: adminToken });
const pwdUserId = allUsers.find(u => u.username === 'smoke_pwd')?.id ?? pwdUser.id;
await expect('delete temp password user', 'delete', '/admin/users/' + pwdUserId, { token: adminToken });

const finalCats = await expect('final categories', 'get', '/admin/categories', { token: adminToken });
const finalTags = await expect('final tags', 'get', '/admin/tags', { token: adminToken });
const finalWp = await expect('final wallpapers', 'get', '/wallpapers');
ok(finalCats.length === cats.length && finalTags.length === tags.length, 'category/tag counts restored', { cats: finalCats.length, tags: finalTags.length });
const smokeTitles = new Set(['冒烟测试作品', '方图测试', '坏文件测试', '未声明版权测试', '管理员不应能投稿']);
ok(finalWp.items.filter(x => smokeTitles.has(x.title)).length === 0, 'no leftover smoke-test wallpaper', finalWp.items.filter(x => smokeTitles.has(x.title)).length);
console.log(`\nALL ${passed} CHECKS PASSED`);
