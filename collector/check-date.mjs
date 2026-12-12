// ath 앱에 들어온 가장 최신 데이터 날짜(한국 시간)만 확인해요. 카드는 만들지 않아요.
const URL_ = process.env.ATH_SUPABASE_URL || 'https://wbmiszonrsxpjzbnppfz.supabase.co';
const KEY = process.env.ATH_SUPABASE_KEY || 'sb_publishable_J8EkuZW7bpB1MGXbHkz8WA_Yl26qAQX';
const r = await fetch(`${URL_}/rest/v1/trends?select=published_at,is_sample,title&order=published_at.desc&limit=200`, { headers: { apikey: KEY, Authorization: 'Bearer ' + KEY } });
if (!r.ok) { console.log(`DATA_ERROR ${r.status}`); process.exit(1); }
const real = (await r.json()).filter(x => !x.is_sample && x.title && x.published_at);
const last = real.map(x => x.published_at).sort().pop();
const kst = last && new Date(new Date(last).getTime() + 9 * 3600e3).toISOString().slice(0, 10);
const n = real.filter(x => new Date(new Date(x.published_at).getTime() + 9 * 3600e3).toISOString().slice(0, 10) === kst).length;
console.log(`LATEST_DATE ${kst} (${n}개, 마지막 ${last})`);
