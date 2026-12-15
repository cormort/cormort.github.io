// 發布前檢查：node check.mjs — 卡片、caseVideos、repoMap 三處資料是否一致
import { readFileSync, existsSync } from 'node:fs';

const root = new URL('./', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');
// ponytail: 依縮排擷取物件常值，改用 projects.json 後可整支刪除
const literal = name => {
    const m = html.match(new RegExp(`^( *)const ${name} = (\\{[\\s\\S]*?^\\1\\});`, 'm'));
    if (!m) throw new Error(`index.html 找不到 ${name}`);
    return new Function(`return ${m[2]}`)();
};
const caseVideos = literal('caseVideos');
const repoMap = literal('repoMap');
const cards = [...html.matchAll(/<article class="card" data-id="([^"]+)"/g)].map(m => m[1]);
const videos = [...html.matchAll(/data-video="([^"]+)"/g)].map(m => m[1]);

const errors = [];
if (!cards.length) errors.push('找不到任何卡片');
for (const id of cards) if (!Object.hasOwn(repoMap, id)) errors.push(`卡片 ${id} 不在 repoMap（HF 專案請明確標 null）`);
for (const key of videos) if (!Object.hasOwn(caseVideos, key)) errors.push(`data-video ${key} 不在 caseVideos`);
// 影片可放在入口站 videos/，或放在各專案並填完整網址（需先上線）
await Promise.all(Object.entries(caseVideos).map(async ([key, v]) => {
    const ok = /^https:/.test(v.file)
        ? await fetch(v.file, { method: 'HEAD' }).then(r => r.ok, () => false)
        : existsSync(new URL(v.file, root));
    if (!ok) errors.push(`${key} 的影片不存在：${v.file}`);
}));

if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
console.log(`OK：${cards.length} 張卡片、${Object.keys(caseVideos).length} 支影片`);
