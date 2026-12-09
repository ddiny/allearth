// 화제에 맞는 에궁이 고르기: 소품(분야) · 표정(분위기) · 행동
// 제목·요약(한국어)과 영어 제목을 보고 정해요. 카드 적용 전 시험 단계예요.

/* 분야 → 소품 (위에서부터 먼저 맞는 것) */
const FIELD = [
  { prop: 'umbrella',   ko: /폭우|호우|장마|태풍|폭설|대설|눈보라|비가|비 소식|강풍|한파|날씨|기상|눈과|눈이 (내|오|와)|서리|어는 비/, en: /\b(rain|storm|typhoon|snow|blizzard|flood|weather|forecast|frost)\b/i },
  { prop: 'gamepad',    ko: /게임|e스포츠|이스포츠|리그 ?오브 ?레전드|LCK|(^|[^A-Za-z0-9])T1(?![A-Za-z0-9])|페이커/, en: /\b(video ?games?|gaming|esports|e-sports|lck|league of legends)\b/i },
  { prop: 'mic',        ko: /신곡|앨범|싱글|발매|컴백|음원|콘서트|가수|공연|예능|토크쇼|톡쇼|방송|리얼리티|진행자|아이돌/, en: /\b(song|album|concert|singer|talk show|reality)\b/i },
  { prop: 'popcorn',    ko: /드라마|영화|개봉|넷플릭스|시리즈|박스오피스/, en: /\b(drama|movie|film|netflix|series)\b/i },
  { prop: 'chart',      ko: /주가|증시|주식|금값|금 ?가격|환율|(?<![가-힣])유가|기름값|휘발유|경제|물가|금리|실적/, en: /\b(stock|shares|price|economy|inflation|gold)\b/i },
  { prop: 'basketball', ko: /농구|NBA|KBL|PBA|(?<!\d)\d{2,3}-\d{2,3}(?!\d)/, en: /\b(nba|basketball)\b/i },
  { prop: 'baseball',   ko: /야구|MLB|KBO|홈런|투수|타자|안타|삼진|다저스|양키스|트윈스|타이거즈|자이언츠|베어스|이글스|라이온즈|랜더스|히어로즈|다이노스|오타니|류현진|이정후|김하성|한국시리즈|월드시리즈/, en: /\b(baseball|mlb)\b/i },
  { prop: 'soccer',     ko: /축구|리그|더비|프리미어|라리가|세리에|챔피언스|유로파|월드컵|득점|\d*호골|결승골|동점골|선제골|역전골|골을|골로|골 |바르셀로나|레알|아틀레티코|맨유|맨시티|리버풀|첼시|아스널|아르센날|토트넘|에버턴|PSG|라피냐|야말|호날두|음바페|이강인|손흥민/, en: /\b(football|soccer|league|derby|fc)\b/i },
];
const WIN = /승리|우승|꺾|연승|역전승|첫 승|결승행|진출|1위|독주|달성|선두/;
/* 이긴 소식 → 만세 자세로 트로피를 번쩍 */
const VICTORY = /승리|우승(?!팀|후보|권| 후보)|이겼|꺾|연승|역전승|첫 승/;
const NEG = /패배|패했|(?<![가-힣])졌|부상|결장|못 나와|실축|강등|탈락|피해|폭우|호우|폭설|대설|하락|급락|논란|비판|취소|사망|연패|유출|해킹|사기|부진|밀리고|고소|소송|경고|긴장|충돌|탈출/;
const WOW = /기록적|기록|역전|최초|깜짝|처음|사상|최고|\d{3,}호/;
const SOFT = /신곡|개봉|인기|공개|방영|복귀|화제/;
/* 어디로 향하는 소식 → 옆모습으로 걷기 */
const GO = /여행|방문|이적|입단|이동|출국|귀국|원정|투어|순방|떠나|향해|향한|결승행|출발|마라톤|행진/;
const HEAVY = /지진|쓰나미|태풍|홍수|산불|화재|폭발|참사|사망|숨져|실종|테러|총격|전쟁|공습|살인|탄핵|시위|파업|군사|교전|난민|무인기|드론 ?공격|미사일|반군/;

export function pickEgung(t) {
  const ko = `${t.title || ''} ${t.short_desc || ''}`, en = t.title_en || '';
  const f = FIELD.find(x => x.ko.test(ko) || (en && x.en.test(en)));
  /* 글로 분야를 모르면 카드의 분류(# 음악 등)로 */
  const CAT = { '음악': 'mic', '예능': 'mic', '영화': 'popcorn', '드라마': 'popcorn', '게임': 'gamepad', '경제': 'chart', '축구': 'soccer', '농구': 'basketball', '야구': 'baseball' };
  let prop = f ? f.prop : (CAT[t.category] || null);
  /* 분야는 모르지만 승리 소식이면 트로피, 그 밖은 신문 */
  if (!prop) prop = WIN.test(ko) && !NEG.test(ko) ? 'trophy' : 'newspaper';
  /* 표정 */
  let face = 'flat';
  if (HEAVY.test(ko) || NEG.test(ko)) face = 'worried';
  else if (WOW.test(ko)) face = 'oh';
  else if (WIN.test(ko)) face = 'big';
  else if (SOFT.test(ko)) face = 'smile';
  /* 행동 */
  /* 행동: 나쁜 소식 → 시무룩, 이긴 소식 → 점프(놀라운 승리도), 놀람 → 갸웃 */
  const action = face === 'worried' ? 'droop' : WIN.test(ko) ? 'jump' : face === 'oh' ? 'tilt' : 'stand';
  /* 승리·우승: 두 팔을 들고 트로피를 번쩍 (축구면 발밑에 공도) */
  if (VICTORY.test(ko) && face !== 'worried') return { prop: 'trophy', face: 'cheer', action: 'cheer', ball: prop === 'soccer' ? 'soccer' : null };
  /* 야구: 투수 소식은 공을 던지는 에궁이, 그 밖은 헬멧 쓴 타자 에궁이. 표정·행동은 소식 분위기대로 */
  const PITCH = /투수|삼진|완봉|완투|선발|피칭|구속|노히트|세이브|마운드|등판/;
  /* 경기 소식은 나쁜 소식이 아니면 신나는 얼굴이 기본 (홈런·호투 등) */
  if (prop === 'baseball') return { prop: 'baseball', figure: PITCH.test(ko) ? 'pitcher' : 'batter', face: face === 'flat' ? 'big' : face, action };
  /* 향하는 소식(나쁜 소식 아님)은 옆모습으로 걸어요. 옆모습은 한 손만 보여서 한 손 소품만 들어요 */
  if (GO.test(ko) && face !== 'worried') {
    return { prop: ['soccer', 'basketball', 'mic', 'umbrella'].includes(prop) ? prop : null, face: 'side', action: 'walk' };
  }
  /* 공 경기 소식은 나쁜 소식이 아니면 신나는 얼굴이 기본 */
  if (['soccer', 'basketball'].includes(prop) && face === 'flat') face = 'big';
  /* 경제 소식이 나쁘면 내려가는 그래프 */
  if (prop === 'chart' && face === 'worried') prop = 'chart_down';
  return { prop, face, action };
}

/* 하루 카드 전체를 보고 같은 소품이 반복되면 모습을 바꿔요.
   나쁜 소식(걱정)은 표정을 그대로 두고 위치·반전만 바꿔요 */
const VARY = [
  {},                                                    // 1번째: 그대로
  { flip: true, pos: 'left' },                           // 2번째: 반전 + 왼쪽
  { pos: 'right', face: 'smile', action: 'jump' },       // 3번째
  { flip: true, face: 'oh', action: 'tilt' },            // 4번째
  { pos: 'left', face: 'smile' },                        // 5번째
];
export function pickDay(topics) {
  const seen = {}, used = new Set();
  const ALT = { stand: 'jump', jump: 'stand', tilt: 'jump' };
  return topics.map(t => {
    const p = pickEgung(t), key = p.figure || p.prop || p.face;
    const n = seen[key] = (seen[key] ?? -1) + 1;
    let out = p;
    if (n > 0) {
      /* 축구는 두 번째에 옆모습으로 공을 차며 걷기 */
      if (p.prop === 'soccer' && p.face === 'big' && n === 1) out = { ...p, face: 'side', action: 'walk', pos: 'left' };
      else {
        out = { ...p, ...VARY[n % VARY.length] };
        /* 소식 분위기로 정한 표정·행동(기본 '활짝'·'서 있기'가 아닌 것)은 그대로 */
        if (p.face !== 'big') { out.face = p.face; out.action = p.action; }
        if (p.figure && !['big', 'smile', 'flat', 'worried', 'oh'].includes(out.face)) out.face = p.face;
      }
    }
    /* 같은 소품·표정·행동이 이미 나왔으면 방향을 바꿔요 */
    const sig = o => `${key}|${o.face}|${o.action}`;
    if (used.has(sig(out))) {
      out = { ...out, flip: !out.flip, pos: out.pos === 'left' ? 'right' : 'left' };
      /* 신나는 얼굴일 때만 행동을 바꿔요. 덤덤·놀람·걱정 소식에서 점프하지 않게 */
      if (ALT[out.action] && ['big', 'smile'].includes(out.face)) out.action = ALT[out.action];
    }
    used.add(sig(out));
    return out;
  });
}
