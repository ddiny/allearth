// 카드 사진 칸을 '에궁이 그림'으로 바꿔요 (CARDS_ART=egung 일 때)
// 화제마다: 찾은 사진을 흐린 배경으로 + 소식에 맞춘 에궁이(소품·표정·행동). 사진이 없으면 분야 색 배경.
// 그림은 collector/egung/tools/pose.py (Python · Pillow · numpy)가 만들어요. 실패하면 사진 그대로 둬요.
import { mkdir, writeFile, readFile, rm } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { pickDay } from './egung-pick.mjs';

const ROOT = fileURLToPath(new URL('./egung/', import.meta.url));

async function saveImage(src, file) {
  if (!src) return false;
  try {
    let buf;
    if (src.startsWith('data:')) buf = Buffer.from(src.split(',')[1], 'base64');
    else { const r = await fetch(src); if (!r.ok) return false; buf = Buffer.from(await r.arrayBuffer()); }
    await writeFile(file, buf); return true;
  } catch { return false; }
}

export async function applyEgungArt({ topics, dir, log = console.log }) {
  const tmp = `${dir}/.egung`; await mkdir(`${tmp}/out`, { recursive: true });
  const picks = pickDay(topics.map(t => ({ title: t.title, short_desc: t.short_desc, title_en: t.title_en, category: t.category_label })));
  const jobs = [];
  for (const [i, t] of topics.entries()) {
    const bg = `${tmp}/bg_${i}.jpg`;
    const hasBg = await saveImage(t.image_url, bg);
    jobs.push({ ...picks[i], bg: hasBg ? bg : null });
  }
  await writeFile(`${tmp}/picks.json`, JSON.stringify(jobs));
  const r = spawnSync('python3', [`${ROOT}tools/pose.py`, `${ROOT}faces`, `${ROOT}props`, `${tmp}/picks.json`, `${tmp}/out`], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`에궁이 그림을 만들지 못했어요: ${String(r.stderr || r.error || '').trim().split('\n').pop()}`);
  for (const [i, t] of topics.entries()) {
    const img = await readFile(`${tmp}/out/scene_${String(i).padStart(2, '0')}.jpg`);
    const photoCredit = jobs[i].bg && t.image_credit ? ` · 배경 ${String(t.image_credit).replace(/^(사진|이미지)\s*:\s*/, '')}` : '';
    t.image_url = 'data:image/jpeg;base64,' + img.toString('base64');
    t.image_credit = `일러스트: allearth (에궁이)${photoCredit}`;
    t.image_position = ''; t.image_focus = '';
    const p = jobs[i]; log(`  · ${t.cc} 에궁이: ${p.figure || p.prop || '소품 없음'} · ${p.face} · ${p.action}${p.bg ? ' (사진 배경)' : ''}`);
  }
  await rm(tmp, { recursive: true, force: true });
}
