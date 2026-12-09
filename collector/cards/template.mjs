// AllEarth · 인스타 카드뉴스 HTML 템플릿 (1080 × 1350, 인스타 4:5)
// 스타일: AllEarth 디자인 가이드(docs/AllEarth_DESIGN_GUIDE.md) 색상·폰트·심볼 로고, 큰 굵은 글자 + 라임 강조, 국기·배지는 스티커처럼.
// 프로필 격자는 표지를 좌우로 약 34px씩 잘라 보여줘서, 중요한 내용은 좌우 64px 안쪽에 둬요.
import { readFileSync } from 'node:fs';

export const W = 1080, H = 1350;
export const FONT_URL = 'https://cards.local/pretendard.woff2';   // cards.mjs가 이 주소로 폰트 파일을 넘겨줘요

/* 나라 정보: 앱 이름, 영문, 국기 파일, 앱의 나라 색 [배경, 무늬] */
export const COUNTRY = {
  KR: { ko: '한국', en: 'KOREA', flag: 'kr', c: ['#3340FF', '#D9DCFF'] },
  JP: { ko: '일본', en: 'JAPAN', flag: 'jp', c: ['#F3B6CD', '#7E1F46'] },
  CN: { ko: '중국', en: 'CHINA', flag: 'cn', c: ['#E8A200', '#3D2A00'] },
  US: { ko: '미국', en: 'USA', flag: 'us', c: ['#E23B3B', '#FFDCDC'] },
  FR: { ko: '프랑스', en: 'FRANCE', flag: 'fr', c: ['#7B61F2', '#E6E0FF'] },
  UK: { ko: '영국', en: 'UK', flag: 'gb', c: ['#1F2B63', '#C9D2FF'] },
  IT: { ko: '이탈리아', en: 'ITALY', flag: 'it', c: ['#2E9E5B', '#DDF5E5'] },
  BR: { ko: '브라질', en: 'BRAZIL', flag: 'br', c: ['#F2D01B', '#0B5B35'] },
  AU: { ko: '호주', en: 'AUSTRALIA', flag: 'au', c: ['#10A5B5', '#D3F4F7'] },
  TH: { ko: '태국', en: 'THAILAND', flag: 'th', c: ['#FF8A3D', '#4A2300'] },
  DE: { ko: '독일', en: 'GERMANY', flag: 'de', c: ['#3A3F4B', '#E6E8EF'] },
  ES: { ko: '스페인', en: 'SPAIN', flag: 'es', c: ['#D6336C', '#FFE0EC'] },
  TR: { ko: '튀르키예', en: 'TÜRKIYE', flag: 'tr', c: ['#9E1B32', '#FFDDE3'] },
  CA: { ko: '캐나다', en: 'CANADA', flag: 'ca', c: ['#0B6E4F', '#D9F5EA'] },
  MX: { ko: '멕시코', en: 'MEXICO', flag: 'mx', c: ['#B7D336', '#2E3A00'] },
  IN: { ko: '인도', en: 'INDIA', flag: 'in', c: ['#B85C00', '#FFE6CC'] },
  ID: { ko: '인도네시아', en: 'INDONESIA', flag: 'id', c: ['#6D4C41', '#F2E3DC'] },
  VN: { ko: '베트남', en: 'VIETNAM', flag: 'vn', c: ['#00897B', '#D6F5F1'] },
  SG: { ko: '싱가포르', en: 'SINGAPORE', flag: 'sg', c: ['#5E6B7A', '#E4E9EE'] },
  TW: { ko: '대만', en: 'TAIWAN', flag: 'tw', c: ['#5E35B1', '#E7DCF8'] },
  /* 2026-12 ath 앱에 새로 생긴 나라 */
  CO: { ko: '콜롬비아', en: 'COLOMBIA', flag: 'co', c: ['#F2C200', '#1B2F6B'] },
  PH: { ko: '필리핀', en: 'PHILIPPINES', flag: 'ph', c: ['#1E4FA3', '#DCE7FA'] },
  NG: { ko: '나이지리아', en: 'NIGERIA', flag: 'ng', c: ['#14824A', '#DCF3E5'] },
  SA: { ko: '사우디', en: 'SAUDI ARABIA', flag: 'sa', c: ['#0F6B3A', '#D8F0E2'] },
  ZA: { ko: '남아공', en: 'SOUTH AFRICA', flag: 'za', c: ['#E0A100', '#173D2C'] },
  EG: { ko: '이집트', en: 'EGYPT', flag: 'eg', c: ['#C8102E', '#FFE0E5'] }
};

/* 국기: collector/cards/flags/*.svg (flag-icons, MIT) 를 data URI로 넣어요 */
const flagCache = {};
export function flagSrc(cc) {
  const f = (COUNTRY[cc] || {}).flag;
  if (!f) return '';
  if (!flagCache[f]) flagCache[f] = 'data:image/svg+xml;base64,' + readFileSync(new URL(`./flags/${f}.svg`, import.meta.url)).toString('base64');
  return flagCache[f];
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const pad = n => String(n).padStart(2, '0');

/* 사진이 없을 때 쓰는 평면 무늬 (앱의 poster()와 같은 8종) */
export function poster(pat, cc, seed) {
  const [bg, fg] = (COUNTRY[cc] || COUNTRY.KR).c, h = hash(seed), a = (h % 7) / 7, b = ((h >> 3) % 5) / 5;
  let g = '';
  switch (pat % 8) {
    case 0: for (let i = 0; i < 8; i++) g += `<circle cx="${250 + a * 60}" cy="${110 + b * 40}" r="${18 + i * 24}" fill="none" stroke="${fg}" stroke-width="${i % 2 ? 3 : 12}"/>`; break;
    case 1: for (let y = 0; y < 9; y++) for (let x = 0; x < 13; x++) g += `<circle cx="${22 + x * 29}" cy="${22 + y * 32}" r="${3 + ((x + y + Math.round(a * 5)) % 4) * 3.2}" fill="${fg}"/>`; break;
    case 2: g += `<circle cx="${190 + a * 40}" cy="300" r="150" fill="${fg}"/><rect x="0" y="262" width="400" height="38" fill="${bg}"/><rect x="0" y="258" width="400" height="5" fill="${fg}"/>`; break;
    case 3: for (let i = -6; i < 14; i++) g += `<rect x="${i * 34}" y="-60" width="${12 + b * 8}" height="440" fill="${fg}" transform="rotate(${-18 - a * 8} 200 150)" opacity=".92"/>`; break;
    case 4: for (let i = 0; i < 4; i++) { const w = 300 - i * 64; g += `<path d="M${200 - w / 2} 300 V${150 + i * 10} a${w / 2} ${w / 2} 0 0 1 ${w} 0 V300 Z" fill="${i % 2 ? bg : fg}" stroke="${fg}" stroke-width="3"/>`; } break;
    case 5: for (let y = 0; y < 5; y++) for (let x = 0; x < 7; x++) if ((x + y + Math.round(a * 3)) % 2 === 0) g += `<rect x="${x * 60 - 10}" y="${y * 60}" width="60" height="60" fill="${fg}" opacity="${(.35 + ((x * y) % 3) * .3).toFixed(2)}"/>`; break;
    case 6: for (let i = 0; i < 7; i++) { let d = 'M-10 ' + (40 + i * 38); for (let x = 0; x <= 420; x += 20) d += ` L${x - 10} ${(40 + i * 38 + Math.sin(x / 38 + i * .7 + a * 6) * 14).toFixed(1)}`; g += `<path d="${d}" fill="none" stroke="${fg}" stroke-width="${i % 2 ? 4 : 10}" stroke-linecap="round"/>`; } break;
    default: g += `<rect x="${60 + a * 40}" y="40" width="190" height="190" fill="${fg}" opacity=".95" transform="rotate(12 150 130)"/><rect x="${170 - b * 30}" y="90" width="170" height="170" fill="none" stroke="${fg}" stroke-width="10" transform="rotate(-8 255 175)"/>`;
  }
  return `<svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice"><rect width="400" height="300" fill="${bg}"/>${g}</svg>`;
}

/* AllEarth 로고: 앱의 브랜드 파일(brand/*.svg)을 그대로 써요. 색은 글자색(currentColor)을 따라가요 */
const brandSvg = name => readFileSync(new URL(`./brand/${name}.svg`, import.meta.url), 'utf8')
  .replace(/<svg[^>]*viewBox="([^"]+)"[^>]*>/, '<svg viewBox="$1" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">')
  .replace(/fill="#23262C"/gi, 'fill="currentColor"');
/* 앱 홈 화면처럼 심볼 로고를 써요 (brand-horizontal 은 '⊕rth' 짧은 조합이라 단독으로 쓰면 이름이 잘 안 읽혀요) */
/* AllEarth 로고 (피그마 Logo 컴포넌트와 같은 구성)
   심볼: 표지·마지막 장 위쪽 (앱 홈 화면처럼)
   가로형: brand-horizontal.svg ('⊕rth') 그대로 */
const LOGO_H = `<span class="logo-h" role="img" aria-label="AllEarth">${brandSvg('brand-horizontal')}</span>`;
/* 표지·마지막 장 위쪽: 심볼만 (앱 홈 화면처럼) */
const LOGO = `<span class="logo" aria-label="AllEarth">${brandSvg('brand-symbol')}</span>`;
const ARROW = '<svg viewBox="0 0 24 24"><path d="M4 12h15M13 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON = {
  save: '<svg viewBox="0 0 24 24"><path d="M6 3h12v18l-6-4.5L6 21z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
  follow: '<svg viewBox="0 0 24 24"><circle cx="10" cy="8" r="4" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3 21c0-4 3.2-6.5 7-6.5s7 2.5 7 6.5M19 8v6M16 11h6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>'
};
/* 스타일은 모두 cards.css 한 파일에 있어요 (design/*.html 예시도 같은 파일을 써요) */
const CSS = readFileSync(new URL('./cards.css', import.meta.url), 'utf8');
/* 폰트: 앱과 같은 Pretendard(한글) + Poppins(영문·숫자). Poppins 는 앱의 파일을 그대로 넣어요 */
const font64 = f => readFileSync(new URL(`./brand/${f}`, import.meta.url)).toString('base64');
const FONT_FACE = `@font-face { font-family:'Pretendard'; src:url('${FONT_URL}') format('woff2'); font-weight:45 920; font-display:block; }
@font-face { font-family:'Poppins'; src:url(data:font/ttf;base64,${font64('Poppins-Regular.ttf')}) format('truetype'); font-weight:400; }
@font-face { font-family:'Poppins'; src:url(data:font/ttf;base64,${font64('Poppins-Bold.ttf')}) format('truetype'); font-weight:700; }`;
const page = body => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><style>${FONT_FACE}\n${CSS}</style></head><body>${body}</body></html>`;
/* 화제 카드 아래: 가로형 로고 + 계정 이름 */
const handleHtml = handle => `<span class="brand-foot">${LOGO_H}${handle ? `<span class="handle">${esc(handle)}</span>` : ''}</span>`;

/* 날짜 표기: '2026-11-06' -> { dot:'2026.11.06', ko:'11월 6일', dow:'FRI' } */
export function dateParts(iso) {
  const d = new Date(iso + 'T00:00:00Z');
  return { dot: `${d.getUTCFullYear()}.${pad(d.getUTCMonth() + 1)}.${pad(d.getUTCDate())}`, ko: `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일`, dow: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getUTCDay()] };
}

/* ---------- 1장: 표지 ---------- */
/* 표지 캐릭터: 지구본을 든 에궁이. 웃는 얼굴 / 무표정(진지한 얼굴에서 눈썹만 뺀) / 진지한 얼굴 */
const egungSrc = f => 'data:image/png;base64,' + readFileSync(new URL('./brand/' + f, import.meta.url)).toString('base64');
const EGUNG_OUTRO = egungSrc('egung-outro.png');   /* 마지막 장: 돋보기와 지구본을 든 에궁이 */
const EGUNG = egungSrc('egung-cover.png'), EGUNG_CALM = egungSrc('egung-cover-calm.png'), EGUNG_SERIOUS = egungSrc('egung-cover-serious.png');
/* 말풍선: 손그림 느낌의 모양, 선 두께 2.5px 고정 */
const BUBBLE = '<svg viewBox="0 0 262 172" aria-hidden="true"><path d="M100 127 C160 132 236 123 252 82 C264 42 220 5 138 3 C60 2 7 30 6 67 C5 100 30 123 72 126 Q72 141 62 150 Q87 140 100 127 Z" fill="#fff" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round"/></svg>';
/* 무거운 소식 (사건·사고·재난·갈등. 선거·여론조사 같은 일반 정치 소식은 무겁지 않게 봐요) — 대표 화제면 에궁이를 진지한 표정으로, 미리보기에서는 뒤로.
   스포츠 기사에 흔한 '부상'·'피해'·'사고' 한 단어는 빼고, '부상자'·'교통사고'처럼 좁은 표현만 봐요 */
export const HEAVY = /지진|쓰나미|태풍|허리케인|홍수|산불|화재|폭발|붕괴|참사|사망|숨져|숨진|사상자|부상자|중상자|실종|이재민|피해자|테러|총격|총기|전쟁|공습|범죄|살인|체포|구속|기소|재판|폭행|성폭|탄핵|시위|파업|(비행기|여객기|항공기|헬기|추락) ?(추락|사고)|질병|감염|확진|(교통|열차|항공|비행기|선박|안전|대형|사망|인명) ?사고|사고로|해킹|정보 ?유출|개인 ?정보|사이버 ?공격|랜섬웨어|군사|교전|무력 ?충돌|국경 ?긴장|고소|소송|무인기|드론 ?공격|미사일|반군/;
export const isLight = t => !HEAVY.test(`${t.title || ''} ${t.short_desc || ''}`);
/* 받침 있으면 '이', 없으면 '가' (브라질이 / 프랑스가) */
export const iga = w => { const c = (w || '').charCodeAt(w.length - 1) - 0xAC00; return c >= 0 && c <= 11171 && c % 28 ? '이' : '가'; };

export function coverHtml({ date, topics, countryCount, total, handle, footText = '' }) {
  const dp = dateParts(date);
  /* 대표 화제 = 화제성 1위 */
  const hero = topics[0];
  if (!hero) return listCoverHtml({ date, topics, countryCount, total, handle, footText });
  /* 3단계: 1위가 무거우면 진지한 에궁이 + '무거운 소식이야', 2위 아래에만 있으면 무표정 에궁이 + '무거운 소식도 있어', 없으면 웃는 에궁이 */
  const light = isLight(hero), anyHeavy = topics.some(t => !isLight(t));
  const say = !light ? '오늘은 조금<br>무거운 소식이야' : anyHeavy ? '오늘은 조금<br>무거운 소식도 있어' : '지구 근황 배달 왔어!';
  const co = COUNTRY[hero.cc];
  /* 미리보기 4개는 가벼운 화제 먼저 (에궁이 옆에 사건·사고가 먼저 오지 않게). 나머지는 '+N개국 더 보기'로 */
  const rest = topics.filter(t => t !== hero), ordered = [...rest.filter(isLight), ...rest.filter(t => !isLight(t))];
  const shown = ordered.slice(0, 4), more = rest.length - shown.length;
  const others = countryCount - 1;
  /* 부제 첫 줄: 대표 화제 제목이 한 줄에 안 들어가면 '…'로 줄여요 ('때문이래요!'가 항상 바로 뒤에 붙게).
     폭 계산: 한글·한자 1, 영문·숫자·기호 0.55, 띄어쓰기 0.3 (34px 기준 한 줄 약 14칸 - '때문이래요!' 약 2.5칸) */
  const w = ch => /\s/.test(ch) ? .3 : /[\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF]/.test(ch) ? 1 : .55;
  let shortTitle = hero.title;
  if ([...hero.title].reduce((n, ch) => n + w(ch), 0) > 11.9) {
    let n = 0, cut = '';
    for (const ch of hero.title) { if (n + w(ch) > 10.9) break; n += w(ch); cut += ch; }
    shortTitle = cut.replace(/[\s,·\-]+$/, '') + '…';
  }
  const rows = shown.map(t => `<li><img class="flag" src="${flagSrc(t.cc)}" alt=""><div><span>${esc(COUNTRY[t.cc].ko)}${t.category_label ? ` · ${esc(t.category_label)}` : ''}</span><b>${esc(t.title)}</b></div></li>`).join('');
  return page(`<div class="card s-cover hero">
  <div class="top">${LOGO}<span class="mono date">${dp.dot} ${dp.dow}</span></div>
  <div class="pill">allearth 지구 근황</div>
  <h1>오늘 <mark>${esc(co.ko)}</mark>${iga(co.ko)}<br>들썩인 이유</h1>
  <p class="sub">${others > 0
    ? `<span class="l1"><em>${esc(shortTitle)}</em><i>때문이래요!</i></span><span>다른 나라 이야기도 에궁이가 챙겨왔어요</span>`
    : `<span class="l1"><em>${esc(shortTitle)}</em><i>때문이래요!</i></span><span>에궁이가 오늘의 화제를 가져왔어요</span>`}</p>
  ${rows ? `<div class="more"><span class="lb">이런 이야기도 있어요</span><ul>${rows}</ul>${more > 0 ? `<span class="plus">+${more}개국 더 보기</span>` : ''}</div>` : ''}
  <div class="bubble">${BUBBLE}<span>${say}</span></div>
  <img class="egung" src="${!light ? EGUNG_SERIOUS : anyHeavy ? EGUNG_CALM : EGUNG}" alt="">
  <div class="foot"><span>${esc(footText || 'allearth가 고른 이야기')} · ${total}장</span><span class="go">넘겨서 보기<span>${ARROW}</span></span></div>
</div>`);
}

/* 화제가 하나도 없을 때를 대비한 예전 목록형 표지 */
export function listCoverHtml({ date, topics, countryCount, total, handle, footText = '' }) {
  const dp = dateParts(date), compact = topics.length > 9;
  const tiles = topics.map((t, i) => {
    const co = COUNTRY[t.cc];
    return `<li><img class="flag" src="${flagSrc(t.cc)}" alt=""><div><span>${esc(co.ko)}${t.category_label ? ` · ${esc(t.category_label)}` : ''}</span><b>${esc(t.title)}</b></div><i class="mono">${pad(i + 2)}</i></li>`;
  }).join('');
  return page(`<div class="card s-cover${compact ? ' compact' : ''}${topics.length === 9 ? ' nine' : ''}">
  <div class="top">${LOGO}<span class="mono date">${dp.dot} ${dp.dow}</span></div>
  <div class="pill">allearth 지구 근황</div>
  <h1>${countryCount}개국에서 지금<br><mark>일어나는 이야기</mark></h1>
  <ul class="list">${tiles}</ul>
  <div class="foot"><span>${esc(footText || 'allearth가 고른 이야기')} · ${total}장</span><span class="go">넘겨서 보기<span>${ARROW}</span></span></div>
</div>`);
}

/* ---------- 2장~: 나라별 화제 (앱 문구 그대로) ---------- */
export function topicHtml(t, { index, total, handle }) {
  const co = COUNTRY[t.cc];
  const img = t.image_url ? `<img class="photo" src="${esc(t.image_url)}" alt="${esc(t.image_alt || '')}" data-photo${t.image_focus ? ` data-focus="${esc(t.image_focus)}"` : ''}${t.image_position ? ` style="object-position:${esc(t.image_position)}"` : ''}>` : '';
  /* 사진 출처: 앱에 적힌 문구를 그대로 사진 아래에 */
  const credit = t.image_url && t.image_credit ? `<p class="credit-line" data-credit>${esc(t.image_credit)}</p>` : '';
  return page(`<div class="card s-topic editorial" data-fit>
  <div class="top">
    <div class="who"><img class="flag" src="${flagSrc(t.cc)}" alt=""><div><b>${esc(co.ko)}</b><span class="mono">${esc(co.en)}</span></div></div>
    <span class="count mono">${pad(index)} / ${pad(total)}</span>
  </div>
  <div class="art${img ? ' has-photo' : ''}" style="--cc:${co.c[0]};--cc2:${co.c[1]}">${poster(hash(t.title) % 8, t.cc, t.title)}<img class="big-flag sticker" src="${flagSrc(t.cc)}" alt="">${img}
    <div class="badge badge--${/HOT/.test(t.badge || '') ? 'hot' : 'new'}"${(t.badge || '').length > 6 ? ' style="font-size:24px"' : ''}>${esc(t.badge || 'TODAY')}</div>
    ${t.category_label ? `<div class="chip"># ${esc(t.category_label)}</div>` : ''}
  </div>
  ${credit}
  <h2 data-shrink><mark>${esc(t.title)}</mark></h2>
  ${t.when ? `<p class="when mono">${esc(t.when)}</p>` : ''}
  <p class="short">${esc(t.short_desc)}</p>
  <div class="foot"><span>${t.source_name ? `출처 · ${esc(t.source_name)}` : ''}</span>${handleHtml(handle)}</div>
</div>`);
}

/* ---------- 마지막 장 (화제가 8개 이하일 때만. 9개면 10장 한도 때문에 빠져요) ---------- */
export function outroHtml({ topics, total, handle }) {
  const acts = [['save', '저장'], ['share', '공유'], ['follow', '팔로우']]
    .map(([k, a]) => `<li><span>${ICON[k]}</span><b>${a}</b></li>`).join('');
  /* 에궁이 뒤 배경: 오늘 나라 국기를 흐리게 흩뿌려요 */
  const ccs = topics.map(t => t.cc).filter(cc => COUNTRY[cc]);
  /* 나라마다 한 번씩만 (겹치지 않게). 자리는 넓게 퍼지는 순서로 채워요 (나라가 적어도 한쪽에 몰리지 않게) */
  const SLOT = [1, 6, 3, 8, 5, 7, 4, 2, 9, 10];
  const bgFlags = [...new Set(ccs)].slice(0, SLOT.length).map((cc, i) => `<img class="s${SLOT[i]}" src="${flagSrc(cc)}" alt="">`).join('');
  return page(`<div class="card s-outro">
  <div class="top">${LOGO}<span class="count mono">${pad(total)} / ${pad(total)}</span></div>
  <h2>더 많은 나라 이야기는<br><mark class="brand-mark">allearth</mark>에서 만나요</h2>
  <p class="sub">프로필 링크에서 지구 한 바퀴 돌아보세요.</p>
  <div class="mascot">${bgFlags ? `<div class="flag-bg" aria-hidden="true">${bgFlags}</div>` : ''}<div class="fig"><img src="${EGUNG_OUTRO}" alt=""><div class="bubble">${BUBBLE}<span>또 올게!</span></div></div></div>
  <p class="ask">오늘의 지구 이야기가 재미있었다면?</p>
  <ul class="acts">${acts}</ul>
  <p class="note">이야기와 일정은 각 공식 출처에서 확인했어요. 이미지 출처는 각 장에 적었어요.</p>
  ${handle ? `<div class="foot"><span></span>${handleHtml(handle)}</div>` : ''}
</div>`);
}

/* 미리보기: 모든 장을 한 장에 모아 보기 */
export function sheetHtml(images, cols = 5) {
  const w = 300, h = 375, gap = 16;
  return `<!doctype html><html><head><meta charset="utf-8"><style>*{margin:0}body{background:#DCD8CF;padding:${gap}px;display:grid;grid-template-columns:repeat(${cols},${w}px);gap:${gap}px;width:max-content}img{width:${w}px;height:${h}px;display:block;border-radius:6px;box-shadow:0 2px 8px rgba(18,19,24,.18)}</style></head><body>${images.map(src => `<img src="${src}">`).join('')}</body></html>`;
}
