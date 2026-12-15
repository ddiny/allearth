// AllEarth · 인스타 카드뉴스 만들기 (이미지까지만 만들고, 게시는 사람이 승인해요)
//  1) 앱의 화제 파일(app/assets/topics/topics.js)을 앱과 똑같이 읽어요 — 글은 한 글자도 바꾸지 않아요
//  2) 앱에 적힌 순서대로 카드 1080×1350 JPEG를 찍어요 (표지 + 화제)
//  3) 캡션(일정·출처·이미지 출처)과 미리보기도 같이 만들어요
//
// 환경 변수
//  CARDS_SOURCE  allearth(기본) = AllEarth 앱 topics.js · ath = 예전 ath 앱의 실시간 화제(Supabase, topics.js 변환 전까지)
//  CARDS_COUNT   화제 카드 수 (기본 8 = 표지 + 8 + 마지막 장 10장, 최대 18). 10장을 넘으면 앱에서 직접 올리기용
//                (인스타 API는 캐러셀 10장까지. 화제가 9개면 마지막 장 없이 10장)
//  CARDS_EXCLUDE 뺄 나라 코드 (예: JP,US). 한 번 뺀 나라는 그 날짜의 exclude.json 에 남아서, 같은 날짜를 다시 만들어도 계속 빠져요
//  CARDS_ART     photo(기본) = 찾은 사진 그대로 · egung = 사진을 흐린 배경으로 + 소식에 맞춘 에궁이 (릴스도 같은 그림)
//  CARDS_REBUILD 1 이면 이미 인스타에 올린 날짜도 다시 만들어요 (기본: 올린 날짜는 건너뜀)
//  CARDS_PREV    지난 결과(날짜별 exclude.json·posted.json)를 받아 둔 폴더, 기본 out/prev
//  CARDS_PHOTOS  0 이면 사진 대신 국기 그래픽 (사진 사용 조건을 확인하기 전 등)
//  PIXABAY_API_KEY (또는 PEXELS_API_KEY) 있으면 사진이 없는 화제에 무료 사진을 찾아 넣어요 (앱 데이터에 사진이 있으면 그걸 우선)
//  CARDS_HASHTAGS 고정 해시태그 (공백으로 구분, 기본 #allearth #지구근황). 남는 자리(최대 5개까지)는 그날 화제 키워드로
//  CARDS_HANDLE  카드 아래 인스타 계정 이름 (예: @glb.gummi). 비우면 로고
//  CARDS_OUT     결과 폴더, 기본 out/cards
//  CARDS_APP_DIR 앱 폴더, 기본 app
//  CARDS_REELS   0 이면 릴스 영상(reel.mp4)을 만들지 않아요. REELS_COUNT(기본 5)·REELS_SECONDS(기본 5) — collector/reels.mjs
// 필요한 패키지: playwright (워크플로에서 설치해요), 릴스용 ffmpeg. 폰트는 앱에 들어 있는 파일을 써요.
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { appendFileSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { W, H, FONT_URL, COUNTRY, coverHtml, topicHtml, outroHtml, sheetHtml, dateParts } from './cards/template.mjs';
import { loadAllEarth, APP_DIR } from './allearth.mjs';
import { loadAth } from './ath.mjs';
import { makeReel } from './reels.mjs';
import { findPhoto, hasPhotoSource, photoSource, setPhotoHistory, photoHistory } from './photos.mjs';
import { applyEgungArt } from './egung-art.mjs';

const SOURCE = (process.env.CARDS_SOURCE || 'allearth').toLowerCase() === 'ath' ? 'ath' : 'allearth';

const MAX_API = 10;   // 인스타 API 캐러셀 한도
/* 해시태그: 인스타가 게시물당 5개로 줄였다는 보도가 있어 5개까지만.
   고정 태그(저장소 변수 CARDS_HASHTAGS, 기본 #allearth #지구근황) + 그날 화제 키워드로 5개를 채워요 */
const tagOf = t => '#' + String(t || '').replace(/^#/, '').replace(/[^0-9A-Za-z가-힣_]/g, '').slice(0, 20);
const BASE_TAGS = (process.env.CARDS_HASHTAGS || '#allearth #지구근황').split(/[\s,]+/).filter(Boolean).map(tagOf).filter(t => t.length > 2);
function hashtags(topics) {
  const out = [...new Set(BASE_TAGS)].slice(0, 5);
  /* 화제 키워드(앱 데이터) → 없으면 카테고리. 검색량 높은 화제부터 */
  for (const t of topics) {
    if (out.length >= 5) break;
    const tag = tagOf(t.keyword || t.category_label);
    if (tag.length > 2 && !out.some(x => x.toLowerCase() === tag.toLowerCase())) out.push(tag);
  }
  return out.join(' ');
}
/* 릴스 캡션: 영상에 나온 화제만, 제목은 앱 글 그대로. 국기 이모지는 나라 코드로 만들어요 (UK → gb) */
const flagEmoji = cc => String((COUNTRY[cc] || {}).flag || cc).toUpperCase().replace(/[A-Z]/g, ch => String.fromCodePoint(0x1F1E6 + ch.charCodeAt(0) - 65));
function reelCaption(picked) {
  return [
    `오늘 지구에서 가장 뜨거운 이야기 ${picked.length}개 🌍`,
    '',
    ...picked.map(t => `${flagEmoji(t.cc)} ${COUNTRY[t.cc].ko} | ${t.title}`),
    '',
    '더 많은 나라 이야기는 allearth에서 만나요 👀',
    '',
    /* 기사 출처 (카드뉴스 캡션과 같은 이름, 겹치면 한 번만) */
    ...(() => { const src = [...new Set(picked.map(t => t.source_name).filter(Boolean))]; return src.length ? [`출처: ${src.join(', ')}`] : []; })(),
    ...(SOURCE === 'ath' ? ['구글 트렌드 기반 · AI 요약이에요. 정확한 내용은 원문 기사로 확인해 주세요.'] : []),
    '',
    hashtags(picked)
  ].join('\n');
}
const HANDLE = (process.env.CARDS_HANDLE || '').trim();
const EXCLUDE = new Set((process.env.CARDS_EXCLUDE || '').toUpperCase().split(',').map(s => s.trim()).filter(Boolean));
const PREV = process.env.CARDS_PREV || 'out/prev';
const REBUILD = /^(1|true|yes|on)$/i.test(process.env.CARDS_REBUILD || '');
/* 그 날짜에 전에 뺀 나라 (exclude.json) */
const savedExclude = date => { try { return JSON.parse(readFileSync(`${PREV}/${date}/exclude.json`, 'utf8')).map(s => String(s).toUpperCase()); } catch { return []; } };
const PHOTOS = !/^(0|false|no|off)$/i.test(process.env.CARDS_PHOTOS || '');
/* 릴스 영상(reel.mp4)도 같이 만들기. CARDS_REELS=0 이면 끔 */
const REELS = !/^(0|false|no|off)$/i.test(process.env.CARDS_REELS || '');
/* 카드 사진 칸: photo = 찾은 사진 그대로 · egung = 사진을 흐린 배경으로 깔고 소식에 맞춘 에궁이. 릴스도 같은 그림을 써요 */
const ART = (process.env.CARDS_ART || 'photo').toLowerCase() === 'egung' ? 'egung' : 'photo';
/* 화제 카드 수: 기본 8개 → 표지 + 8개국 + 마지막 장(더 많은 나라 이야기는…) = 10장 (인스타 API 한도) */
const COUNT = Math.min(18, Math.max(1, parseInt(process.env.CARDS_COUNT || '8', 10) || 8));
const OUT = process.env.CARDS_OUT || 'out/cards';
const HISTORY = process.env.CARDS_PHOTO_HISTORY || `${OUT}/photo-history.json`;
const log = (...a) => console.log(...a);
const kstDate = iso => new Date(new Date(iso).getTime() + 9 * 3600e3).toISOString().slice(0, 10);

/* Pretendard: 앱의 폰트 파일 그대로 */
function loadFont() {
  const f = join(APP_DIR, 'assets/fonts/PretendardVariable.woff2');
  if (existsSync(f)) return readFileSync(f);
  console.warn('⚠ 앱 폰트(PretendardVariable.woff2)가 없어서 기본 글꼴로 그려요');
  return null;
}

/* ---------- 1. 앱 화제 읽기 ---------- */
async function pick() {
  let { rows, date, dateLabel } = SOURCE === 'ath' ? await loadAth({ max: Math.min(COUNT, 9), exclude: EXCLUDE, allow: new Set(Object.keys(COUNTRY)), log }) : loadAllEarth();
  /* 같은 날짜를 전에 만들 때 뺀 나라가 있으면 이번에도 빼요 (확인을 마친 카드가 다시 바뀌지 않게) */
  const saved = savedExclude(date).filter(cc => !EXCLUDE.has(cc));
  if (saved.length) {
    log(`  · ${date} 에 전에 뺀 나라를 이번에도 빼요: ${saved.join(', ')}`);
    saved.forEach(cc => EXCLUDE.add(cc));
    if (SOURCE === 'ath') ({ rows, date, dateLabel } = await loadAth({ max: Math.min(COUNT, 9), exclude: EXCLUDE, allow: new Set(Object.keys(COUNTRY)), log: () => {} }));
  }
  if (SOURCE !== 'ath') log(`AllEarth 앱 화제를 읽어요 (topics.js · ${dateLabel} · ${rows.length}개)`);
  const topics = rows
    .filter(r => COUNTRY[r.cc] && !EXCLUDE.has(r.cc) && r.title)
    .sort((a, b) => a.order - b.order)
    .slice(0, COUNT)
    .map(r => ({ ...r, image_url: PHOTOS ? r.image_url : null }));
  const unknown = rows.filter(r => !COUNTRY[r.cc]).map(r => r.cc);
  if (unknown.length) log(`  ⚠ 카드 나라 목록에 없는 나라는 빠져요: ${unknown.join(', ')} (collector/cards/template.mjs 의 COUNTRY 에 추가하면 돼요)`);
  return { topics, date };
}

/* ---------- 2. 찍기 ---------- */
/* 글이 넘치면 제목 글자를 조금씩 줄여요 */
async function fit(page) {
  return page.evaluate(() => {
    const box = document.querySelector('[data-fit]');
    if (!box) return {};
    const over = () => box.scrollHeight > box.clientHeight + 1;
    const h = box.querySelector('[data-shrink]');
    let fs = h ? parseFloat(getComputedStyle(h).fontSize) : 0;
    /* 사진 칸 높이를 모든 장에서 같게: 제목은 한 줄로 (길면 글자를 줄여요), 설명은 두 줄 안으로 */
    let wrapped = false;
    if (h) {
      h.style.whiteSpace = 'nowrap';
      const h0 = h.offsetHeight;
      while (h.scrollWidth > h.clientWidth + 1 && fs > 56) { fs -= 2; h.style.fontSize = fs + 'px'; }
      if (h.scrollWidth > h.clientWidth + 1) { h.style.whiteSpace = ''; wrapped = true; }   // 너무 길면 두 줄 (사진이 조금 작아져요)
      else { h.style.height = h0 + 'px'; h.style.lineHeight = h0 + 'px'; }   // 글자를 줄여도 제목 칸 높이는 그대로
    }
    const sh = box.querySelector('.short');
    let sfs = sh ? parseFloat(getComputedStyle(sh).fontSize) : 0, lines = 0;
    const shLines = () => Math.round(sh.scrollHeight / parseFloat(getComputedStyle(sh).lineHeight));
    while (sh && shLines() > 2 && sfs > 27) { sfs -= 1; sh.style.fontSize = sfs + 'px'; }
    if (sh) lines = shLines();
    while (h && over() && fs > 56) { fs -= 4; h.style.fontSize = fs + 'px'; }
    return { overflow: over(), wrapped, descLines: lines };
  });
}

async function shoot(page, html, file) {
  await page.setContent(html, { waitUntil: 'networkidle', timeout: 30000 }).catch(() => {});
  const photo = await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map(img => img.complete ? null : new Promise(r => { img.onload = img.onerror = r; setTimeout(r, 8000); })));
    const photo = document.querySelector('img[data-photo]');
    if (photo && !photo.naturalWidth) { photo.closest('.art')?.classList.remove('has-photo'); photo.remove(); document.querySelector('[data-credit]')?.remove(); }   // 못 불러온 사진은 빼고 국기 그래픽으로
    /* data-focus="bright": 어두운 배경의 밝은 주인공(달 등)이 잘리지 않게 가운데로 */
    const f = document.querySelector('img[data-photo][data-focus="bright"]');
    if (f && f.naturalWidth) {
      const n = 96, k = n / Math.max(f.naturalWidth, f.naturalHeight), w = Math.round(f.naturalWidth * k), h = Math.round(f.naturalHeight * k);
      const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.drawImage(f, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h).data; let sx = 0, sy = 0, sn = 0, max = 0;
      for (let i = 0; i < d.length; i += 4) max = Math.max(max, d[i] + d[i + 1] + d[i + 2]);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; if (d[i] + d[i + 1] + d[i + 2] > max * .6) { sx += x; sy += y; sn++; } }
      if (sn) {
        const cx = (sx / sn + .5) / w, cy = (sy / sn + .5) / h, bw = f.clientWidth, bh = f.clientHeight;
        const s = Math.max(bw / f.naturalWidth, bh / f.naturalHeight), iw = f.naturalWidth * s, ih = f.naturalHeight * s;
        const pos = (cc, I, B) => I - B < 1 ? 50 : Math.min(100, Math.max(0, (cc * I - B / 2) / (I - B) * 100));
        f.style.objectPosition = `${pos(cx, iw, bw).toFixed(1)}% ${pos(cy, ih, bh).toFixed(1)}%`;
      }
    }
    return !!document.querySelector('img[data-photo]');
  });
  const res = await fit(page);
  const buf = await page.screenshot({ type: 'jpeg', quality: 92, clip: { x: 0, y: 0, width: W, height: H } });
  await writeFile(file, buf);
  return { ...res, buf, photo };
}

/* ---------- 3. 캡션 (앱 문구 그대로) ---------- */
function caption({ date, topics, countries }) {
  const dp = dateParts(date);
  const credits = topics.filter(t => t.photoShown && t.image_credit);
  return [
    `${dp.ko}, allearth 지구 근황`,
    '',
    `${countries}개국에서 지금 일어나는 이야기를 모았어요.`,
    ...(SOURCE === 'ath' ? ['나라별 구글 트렌드 급상승 검색어와 관련 뉴스를 AI로 요약했어요. 정확한 내용은 원문 기사로 확인해 주세요.'] : []),
    '',
    ...topics.map(t => `${flagEmoji(t.cc)} ${COUNTRY[t.cc].ko} | ${t.title}${t.when ? ` (${t.when})` : ''}`),   // 릴스 캡션처럼 국기 이모지
    '',
    '출처',
    ...topics.filter(t => t.source_name).map(t => `${COUNTRY[t.cc].ko}: ${t.source_name}`),
    ...(credits.length ? ['', '이미지', ...credits.map(t => `${COUNTRY[t.cc].ko}: ${t.image_credit.replace(/^(이미지|사진):\s*/, '')}`)] : []),
    '',
    hashtags(topics)
  ].join('\n');
}

/* ---------- 실행 ---------- */
export async function main() {
  const { topics, date } = await pick();
  /* 검수에서 고친 글 (collector/overrides/날짜.json, 나라 코드별 title·short_desc·when·keyword(해시태그)·photo_q(사진 검색어)). 앱 데이터는 그대로 두고 그날 카드에만 적용해요 */
  try {
    const fix = JSON.parse(readFileSync(new URL(`./overrides/${date}.json`, import.meta.url), 'utf8'));
    for (const t of topics) {
      const f = fix[t.cc]; if (!f) continue;
      for (const k of ['title', 'short_desc', 'when', 'keyword']) if (typeof f[k] === 'string' && f[k].trim()) t[k] = f[k].trim();
      if (f.when === '') t.when = '';   // 장소를 ""로 주면 장소 줄을 비워요
      if (f.photo_q) t.photo_q = [].concat(f.photo_q).map(String).filter(Boolean);   // 검수에서 정한 사진 검색어 (먼저 찾아요)
      log(`  · ${t.cc} 검수한 글로 바꿔요 (${Object.keys(f).join(', ')})`);
    }
  } catch (e) { if (e.code !== 'ENOENT') log(`  ⚠ 검수 파일을 읽지 못했어요: ${e.message}`); }
  /* 이미 인스타에 올린 날짜는 다시 만들지 않아요 (올린 카드·릴스가 바뀌지 않게). CARDS_REBUILD=1 이면 다시 만들어요 */
  if (!REBUILD && existsSync(`${PREV}/${date}/posted.json`)) {
    const msg = `${date} 카드는 이미 인스타에 올렸어요. 새 화제가 아직 없어서 다시 만들지 않았어요.`;
    log('  · ' + msg);
    if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `## 카드뉴스\n${msg}\n(꼭 다시 만들려면 '매일 카드뉴스 만들기'를 직접 실행하면서 '올린 날짜도 다시 만들기'를 체크해요)\n`);
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `date=${date}\nskipped=1\n`);
    return;
  }
  if (!topics.length) throw new Error('카드로 만들 화제가 없어요 (app/assets/topics/topics.js 확인)');
  /* 사진이 없는 화제는 Pexels 무료 사진으로 채워요 */
  if (PHOTOS && hasPhotoSource()) {
    log(`사진이 없는 화제에 ${photoSource()} 무료 사진을 찾아요…`);
    /* 지난 날짜에 쓴 사진 기록: 같은 사진이 매일 반복되지 않게 (cards-images 브랜치에 보관) */
    let hist = [];
    try { hist = JSON.parse(await readFile(HISTORY, 'utf8')); } catch { /* 처음이면 없음 */ }
    setPhotoHistory(hist, date);
    for (const t of topics.filter(t => !t.image_url)) {
      const p = await findPhoto({ titleEn: t.title_en, textKo: `${t.title} ${t.short_desc}`, category: t.category_key || t.category_label, countryEn: COUNTRY[t.cc].en.toLowerCase(), prefer: t.photo_q, log });
      if (p) { t.image_url = p.url; t.image_credit = p.credit; t.image_focus = p.focus; log(`  · ${t.cc} 사진: "${p.query}" → ${p.credit}`); }
      else log(`  · ${t.cc} 어울리는 사진을 못 찾아 국기 그래픽으로 둬요`);
    }
    await mkdir(OUT, { recursive: true });
    await writeFile(HISTORY, JSON.stringify(photoHistory()));
  } else if (PHOTOS && topics.some(t => !t.image_url)) log('  · 사진이 없는 화제는 국기 그래픽으로 (PIXABAY_API_KEY 를 넣으면 무료 사진을 찾아 넣어요)');
  const artWarn = [];
  if (ART === 'egung') {
    log('에궁이 그림으로 바꿔요…');
    try { await applyEgungArt({ topics, dir: OUT, log }); }
    catch (e) { artWarn.push(`${e.message} — 사진 그대로 만들었어요`); log(`  ⚠ ${e.message}`); }
  }
  const countries = new Set(topics.map(t => t.cc)).size;
  /* 자동 게시 한도(10장) 안에서 화제를 우선해요: 화제 9개면 마지막 장을 빼고 10장 */
  const withOutro = topics.length + 2 <= MAX_API || topics.length + 1 > MAX_API;
  const total = topics.length + 1 + (withOutro ? 1 : 0);
  const dir = `${OUT}/${date}`;
  await mkdir(dir, { recursive: true });
  log(`${date} · ${countries}개국 ${topics.length}개 화제 → 카드 ${total}장${total > MAX_API ? ' (10장 초과: 앱에서 직접 올리기용)' : ''}`);

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const font = loadFont();
  await page.route(FONT_URL, route => font ? route.fulfill({ body: font, contentType: 'font/woff2' }) : route.abort());
  const files = [], warn = [...artWarn];
  try {
    const slides = [
      { name: '01-cover.jpg', html: coverHtml({ date, topics, countryCount: countries, total, handle: HANDLE, footText: SOURCE === 'ath' ? '구글 트렌드 기반 · AI 요약' : '' }) },
      ...topics.map((t, i) => ({ name: `${String(i + 2).padStart(2, '0')}-${t.cc.toLowerCase()}.jpg`, html: topicHtml(t, { index: i + 2, total, handle: HANDLE }), t })),
      ...(withOutro ? [{ name: `${String(total).padStart(2, '0')}-outro.jpg`, html: outroHtml({ topics, total, handle: HANDLE }) }] : [])
    ];
    for (const s of slides) {
      const r = await shoot(page, s.html, `${dir}/${s.name}`);
      files.push({ name: s.name, buf: r.buf });
      if (s.t) s.t.photoShown = r.photo;
      if (r.overflow) warn.push(`${s.name}: 글이 길어서 잘렸을 수 있어요`);
      if (r.wrapped) warn.push(`${s.name}: 제목이 길어 두 줄이 됐어요 (사진 칸이 다른 장보다 작아요)`);
      log(`  ✓ ${s.name}${r.overflow ? ' ⚠ 넘침' : ''}`);
    }
    await page.setViewportSize({ width: 1600, height: 1000 });
    await page.setContent(sheetHtml(files.map(f => 'data:image/jpeg;base64,' + f.buf.toString('base64'))), { waitUntil: 'load' });
    await page.screenshot({ path: `${dir}/preview.jpg`, type: 'jpeg', quality: 85, fullPage: true });
  } finally { await browser.close(); }

  const cap = caption({ date, topics, countries });
  await writeFile(`${dir}/caption.txt`, cap + '\n');
  /* 뺀 나라 기록: 같은 날짜를 다시 만들 때 그대로 적용돼요 */
  if (EXCLUDE.size) await writeFile(`${dir}/exclude.json`, JSON.stringify([...EXCLUDE].sort()) + '\n');
  await writeFile(`${dir}/cards.json`, JSON.stringify({ date, countries, slides: files.map(f => f.name), topics: topics.map(t => ({ cc: t.cc, title: t.title, source: t.source_url, photo: t.photoShown ? t.image_credit : null })) }, null, 1));

  /* 릴스 영상: 실패해도 카드는 그대로 써요 */
  let reel = null;
  if (REELS) {
    log('\n릴스 영상을 만들어요…');
    try {
      reel = await makeReel({ date, topics, dir, font, log });
      reel.caption = reelCaption(topics.slice(0, reel.topics));
      await writeFile(`${dir}/reel-caption.txt`, reel.caption + '\n');
    }
    catch (e) { warn.push(`릴스 영상을 만들지 못했어요: ${e && e.message || e}`); log(`  ⚠ 릴스: ${e && e.message || e}`); }
  }

  /* 앱 화제 날짜가 지났으면 알려줘요 (요약에 '오늘'·'내일' 같은 말이 있어 늦게 올리면 틀린 말이 돼요) */
  const age = Math.round((Date.parse(kstDate(new Date().toISOString())) - Date.parse(date)) / 864e5);
  if (age >= 1 && SOURCE !== 'ath') { warn.unshift(`앱 화제 날짜가 ${date}로 ${age}일 지났어요. 요약의 '오늘'·'내일' 같은 표현이 지금과 맞지 않을 수 있어요. topics.js 를 새로 고친 뒤 올리는 걸 추천해요.`); log(`  ⚠ 화제 날짜 ${date} · ${age}일 지남`); }
  if (total > MAX_API) warn.push(`카드가 ${total}장이라 자동 게시는 안 돼요 (API 한도 10장). Artifacts에서 내려받아 앱으로 올려주세요.`);

  const summary = `## 카드뉴스 (${date} · ${SOURCE === 'ath' ? 'ath 앱 실시간 화제' : 'AllEarth 앱 화제'} · 그림: ${ART === 'egung' ? '에궁이' : '사진'})\n${countries}개국 ${topics.length}개 화제, 카드 ${total}장\n\n` +
    topics.map((t, i) => `${i + 2}. **${COUNTRY[t.cc].ko}** ${t.title}`).join('\n') +
    (reel ? `\n\n릴스 영상: reel.mp4 (${reel.topics}개 화제 · ${reel.seconds.toFixed(0)}초, 소리 없음 — 올릴 때 인스타 앱에서 음악을 골라 주세요)` + (reel.caption ? `\n\n릴스 캡션 (복사해서 쓰세요, reel-caption.txt):\n\`\`\`\n${reel.caption}\n\`\`\`` : '') : '') +
    (warn.length ? `\n\n확인 필요:\n${warn.map(w => '- ' + w).join('\n')}` : '') + '\n';
  log('\n' + cap);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `date=${date}\ndir=${dir}\n`);
}
if (import.meta.url === `file://${process.argv[1]}`) main().catch(e => { console.error('✗ ' + (e && e.message || e)); process.exit(1); });
