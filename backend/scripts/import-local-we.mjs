// 可选脚本：从“本机”Wallpaper Engine 创意工坊读取少量预览图并导入 lumiwall 本地演示画廊。
// 只上传预览图（裁成 16:9 的 JPEG）到本机后端，不修改 Wallpaper Engine 原文件，也不会上传到外网。
// 用法：先启动后端并确保数据库/演示账号已就绪，然后运行：
//   node scripts/import-local-we.mjs --limit 6
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const BASE = process.env.LUMIWALL_API || 'http://127.0.0.1:8080/api';
const PASSWORD = '123456';
const HELP = `
用法: node scripts/import-local-we.mjs [选项]

可选参数:
  --limit N        导入数量，默认 6，范围 1-20（“只取一点”）
  --dir PATH       手动指定 Wallpaper Engine 工坊目录（431960）
  --category NAME  导入到哪个分类，默认“动漫”（找不到则用第一个分类）
  --tags A,B       标签，默认“本地导入,WE工坊”
  --dry-run        只扫描并裁剪预览图，打印结果，不上传
  --help           显示本帮助

说明:
  - 自动从 Steam 注册表 / libraryfolders.vdf / 常见 Steam 库目录查找
    steamapps\\workshop\\content\\431960。
  - 只读取每张壁纸自带的预览图（preview.jpg/png/gif），居中裁成 1920x1080。
  - 只上传到本机后端 ${BASE}，不会修改或上传 Wallpaper Engine 的壁纸本体。
  - 需要后端已启动、demo 账号已存在（先运行 node scripts/seed-demo.mjs）。
`;

function getArg(name, fallback = '') {
  const i = process.argv.indexOf(name);
  return i >= 0 && i + 1 < process.argv.length ? process.argv[i + 1] : fallback;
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
    throw new Error(`无法连接后端 ${BASE + urlPath}: ${err.message}`);
  }
  const text = await res.text();
  let json;
  try { json = JSON.parse(text); } catch { json = { code: res.status, message: text.slice(0, 200) }; }
  return { http: res.status, ...json };
}

function ok(r, label) {
  if (r.code !== 200) throw new Error(`${label} 失败: code=${r.code} message=${r.message || ''}`);
  return r.data;
}

async function loginExisting(username, label) {
  const r = await api('post', '/auth/login', { body: { username, password: PASSWORD } });
  if (r.code !== 200) {
    throw new Error(`无法登录演示账号 ${username}（${label}，密码 ${PASSWORD}）。请先运行 node scripts/seed-demo.mjs。`);
  }
  return r.data;
}

function makeTitle(raw, sourceId) {
  let title = String(raw || '').replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (title.length < 2) title = 'WE工坊壁纸 ' + sourceId;
  return title.slice(0, 40);
}

async function main() {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(HELP);
    return;
  }
  let limit = parseInt(getArg('--limit', '6'), 10);
  if (!Number.isFinite(limit)) limit = 6;
  limit = Math.max(1, Math.min(20, limit));
  const sourceDir = getArg('--dir', '');
  const categoryPref = getArg('--category', '动漫');
  const tags = getArg('--tags', '本地导入,WE工坊')
    .split(',').map(s => s.trim()).filter(Boolean).slice(0, 5);
  const dryRun = process.argv.includes('--dry-run');

  console.log(`准备从本机 Wallpaper Engine 读取最多 ${limit} 张预览图（仅本地演示，不改动原文件）...`);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lumiwall-we-'));
  try {
    const manifestPath = path.join(tmpDir, 'manifest.json');
    const psArgs = [
      '-NoProfile', '-ExecutionPolicy', 'Bypass',
      '-File', path.join(__dirname, 'convert-local-we.ps1'),
      '-OutDir', tmpDir, '-Limit', String(limit), '-Manifest', manifestPath,
    ];
    if (sourceDir.trim()) psArgs.push('-SourceRoot', sourceDir.trim());
    const prep = spawnSync('powershell.exe', psArgs, { encoding: 'utf8' });
    if (prep.stdout) process.stdout.write(prep.stdout);
    if (prep.status === 2) {
      console.log('\n未找到本机 Wallpaper Engine 创意工坊目录（431960），已跳过本机导入；原有演示数据不受影响。');
      if (!sourceDir.trim()) console.log('如果你的 Steam 装在特殊位置，可以用 --dir "你的\\steamapps\\workshop\\content\\431960" 手动指定。');
      return;
    }
    if (prep.status !== 0) {
      const tail = (prep.stderr || '').trim().split(/\r?\n/).slice(-4).join(' | ');
      throw new Error(`扫描/裁剪本机预览图失败 (exit ${prep.status})${tail ? ': ' + tail : ''}`);
    }
    if (!fs.existsSync(manifestPath)) throw new Error('预览图清单没有生成：' + manifestPath);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    const items = Array.isArray(manifest.items) ? manifest.items : [];
    if (!items.length) {
      console.log('\n本机 Wallpaper Engine 工坊中没有找到可用的预览图（preview.jpg/png/gif），已跳过。');
      return;
    }
    console.log(`\n找到 ${manifest.scanned} 张候选预览图，将导入 ${items.length} 张。来源目录：${(manifest.dirs || []).join('; ')}`);
    if (dryRun) {
      for (const it of items) console.log(`  [dry-run] 工坊 ID=${it.id}  标题=${it.title || '(无标题)'}  已裁剪=${it.previewPath}`);
      console.log('\n--dry-run 模式：没有上传任何内容。');
      return;
    }

    const pub = ok(await api('get', '/wallpapers'), '读取公开画廊');
    const categories = pub.categories || [];
    if (!categories.length) throw new Error('画廊里还没有分类，请先运行 node scripts/seed-demo.mjs 初始化演示数据。');
    const cat = categories.find(c => c.name === categoryPref) || categories.find(c => c.name === '动漫') || categories[0];

    const admin = await loginExisting('admin', '管理员');
    let creator;
    try {
      creator = await loginExisting('creator', '创作者');
    } catch (err) {
      const reg = await api('post', '/auth/register', {
        body: { username: 'creator', nickname: 'lumiwall 创作者', email: 'creator@lumiwall.local', password: PASSWORD },
      });
      if (reg.code !== 200 && reg.code !== 409) throw new Error(`creator 账号不可用，请先运行 node scripts/seed-demo.mjs: ${reg.message || ''}`);
      creator = await loginExisting('creator', '创作者');
    }

    const adminList = ok(await api('get', '/admin/wallpapers', { token: admin.token }), '读取后台壁纸列表');
    const existingTitles = new Set(adminList.map(w => w.title));
    const imported = [];
    let skipped = 0;

    for (const it of items) {
      const marker = `创意工坊 ID：${it.id}`;
      if (adminList.some(w => String(w.description || '').includes(marker))) {
        console.log(`  跳过（已导入过该工坊预览图）：${it.title || it.id}`);
        skipped++;
        continue;
      }
      const base = makeTitle(it.title, it.id);
      let title = base;
      if (existingTitles.has(title)) {
        const suffix = ' #' + String(it.id).slice(-6);
        title = (base.slice(0, 40 - suffix.length) + suffix).slice(0, 40);
      }
      if (existingTitles.has(title)) {
        console.log(`  跳过（画廊里已有同名作品）：${title}`);
        skipped++;
        continue;
      }
      if (!it.previewPath || !fs.existsSync(it.previewPath)) {
        console.log(`  跳过（预览图文件不存在）：${it.id}`);
        skipped++;
        continue;
      }
      const meta = {
        title,
        description: `从本机 Wallpaper Engine 创意工坊导入的演示预览图（创意工坊 ID：${it.id}，仅本地演示，原文件未改动）。`,
        categoryId: cat.id,
        tags,
        declared: true,
      };
      const form = new FormData();
      form.append('file', new Blob([fs.readFileSync(it.previewPath)], { type: 'image/jpeg' }), `${it.id}.jpg`);
      form.append('metadata', new Blob([JSON.stringify(meta)], { type: 'application/json' }));

      const up = await api('post', '/wallpapers', { token: creator.token, form });
      if (up.code !== 200) throw new Error(`上传失败「${title}」: ${up.message || up.code}`);
      const id = up.data.id;
      const audit = await api('put', `/admin/wallpapers/${id}/audit`, {
        token: admin.token, body: { status: 'approved', reason: '' },
      });
      if (audit.code !== 200) {
        try { await api('delete', `/admin/wallpapers/${id}`, { token: admin.token }); } catch {}
        throw new Error(`审核通过失败「${title}」: ${audit.message || audit.code}`);
      }
      existingTitles.add(title);
      imported.push({ id, title, sourceId: it.id });
      console.log(`  ✓ ${title}  (工坊 ID ${it.id})`);
    }

    console.log('\n本机 Wallpaper Engine 演示壁纸导入完成');
    console.log(JSON.stringify({
      importedCount: imported.length,
      skippedCount: skipped,
      category: cat.name,
      tags,
      imported,
      next: '刷新前端画廊页面即可看到新导入的演示壁纸（本脚本只取预览图，未复制壁纸本体）',
    }, null, 2));
  } finally {
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  }
}

main().catch(err => {
  console.error('\n本机 Wallpaper Engine 导入失败: ' + err.message);
  process.exit(1);
});
