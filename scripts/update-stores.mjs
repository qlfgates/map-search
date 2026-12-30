// 전국 상가 정보를 공공데이터포털 오픈API(소상공인시장진흥공단_상가(상권)정보)에서 받아 stores/에 지역별 파일로 만든다.
// GitHub Actions(.github/workflows/stores.yml)가 분기마다 실행한다. 인증키는 DATA_GO_KR_KEY로만 받고 출력하지 않는다.
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {REGIONS, regionName, findSido, dongsOf} from '../src/regions.js';

const BASE = process.env.STORES_API || 'https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInDong';
const RAW = (process.env.DATA_GO_KR_KEY || '').trim();
if (!RAW) { console.error('DATA_GO_KR_KEY가 없습니다. 저장소 Settings → Secrets and variables → Actions에 추가하세요.'); process.exit(1); }
const KEY = RAW.includes('%') ? RAW : encodeURIComponent(RAW);
const ROWS = 1000, PARALLEL = 4, wait = ms => new Promise(r => setTimeout(r, ms));

class Refused extends Error {}
async function page(sido, no) {
  for (let turn = 1; ; turn++) {
    try {
      const res = await fetch(`${BASE}?serviceKey=${KEY}&pageNo=${no}&numOfRows=${ROWS}&divId=ctprvnCd&key=${sido}&type=json`, {signal: AbortSignal.timeout(60000)});
      const text = await res.text();
      let d;
      try { d = JSON.parse(text); } catch {
        const why = text.match(/<(?:returnAuthMsg|errMsg|resultMsg)>([^<]*)/)?.[1] || text.replaceAll(RAW, '***').replaceAll(KEY, '***').slice(0, 120);
        if (res.status === 401 || res.status === 403 || /KEY|DENIED|LIMITED|Unauthorized|Forbidden/i.test(why)) throw new Refused(`인증키 또는 사용량 문제: ${res.status} ${why}`);
        throw Error(`${res.status} ${why}`);
      }
      const code = d.header?.resultCode;
      if (code === '03') return {total: 0, items: []};
      if (code !== '00') throw Error(`${code} ${d.header?.resultMsg}`);
      return {total: +d.body.totalCount, items: d.body.items || [], month: d.header.stdrYm};
    } catch (e) {
      if (e instanceof Refused || turn === 5) throw e;
      await wait(turn * (process.env.STORES_API ? 10 : 3000));
    }
  }
}

// 자료의 시·도, 시·군·구 이름을 사이트의 지역 이름에 맞춘다. 행정구역이 바뀌어 이름이 다르면 동 이름으로 찾는다.
const SHORT = {전라북도: '전북특별자치도', 강원도: '강원특별자치도', 광주광역시: '전남광주통합특별시', 전라남도: '전남광주통합특별시', 제주도: '제주특별자치도', 세종시: '세종특별자치시',
  충청북도: '충북', 충청남도: '충남', 경상북도: '경북', 경상남도: '경남', 경기도: '경기'};
const sidoOf = n => findSido(SHORT[n] || n) || findSido(n.replace(/(특별시|광역시)$/, ''));
function regionOf(s) {
  const sido = sidoOf(s.ctprvnNm || ''), r = REGIONS.find(r => r.name === sido);
  if (!r) return null;
  if (!r.gu.length) return sido;
  if (r.gu.includes(s.signguNm)) return regionName({sido, gu: s.signguNm});
  const words = (s.lnoAdr || '').split(' ');
  const hits = r.gu.filter(gu => dongsOf({sido, gu}).some(d => words.includes(d)));
  const near = hits.length > 1 ? hits.filter(gu => gu.split(' ')[0] === (s.signguNm || '').split(' ')[0]) : hits;
  return near.length === 1 ? regionName({sido, gu: near[0]}) : `${sido} *`; // 정하지 못한 곳
}

const clean = t => String(t ?? '').replace(/\s+/g, ' ').trim();
const groups = new Map(), seen = new Set();
let expected = 0, month = '', lost = 0;
function add(items) {
  for (const s of items) {
    if (seen.has(s.bizesId)) continue;
    seen.add(s.bizesId);
    const region = regionOf(s);
    if (!region) { lost++; continue; }
    if (!groups.has(region)) groups.set(region, []);
    groups.get(region).push([s.bizesNm, s.brchNm, s.indsSclsNm, s.rdnmAdr, s.lnoAdr].map(clean).join('\t'));
  }
}

try {
  // 시·도 코드는 두 자리다. 없는 코드는 '자료 없음'으로 돌아온다.
  const codes = process.env.STORES_CODES?.split(',') || Array.from({length: 46}, (_, i) => String(i + 11));
  const jobs = [];
  for (const c of codes) {
    const first = await page(c, 1);
    if (!first.total) continue;
    expected += first.total; month ||= first.month || '';
    add(first.items);
    for (let n = 2; n <= Math.ceil(first.total / ROWS); n++) jobs.push([c, n]);
    console.log(`시·도 ${c}: ${first.total}곳`);
  }
  let done = 0;
  await Promise.all(Array.from({length: PARALLEL}, async () => {
    for (let j; (j = jobs.shift());) { add((await page(...j)).items); if (++done % 200 === 0) console.log(`${done}쪽 받음`); }
  }));
} catch (e) { console.error(`받지 못했습니다. ${e.message}`); process.exit(1); }

const kept = seen.size - lost;
console.log(`전체 ${expected}곳 중 ${kept}곳, 지역 이름을 모르는 곳 ${lost}`);
if (!expected || kept < expected * 0.98) { console.error('빠진 자료가 많아 이전 자료를 그대로 둡니다.'); process.exit(1); }

rmSync('stores', {recursive: true, force: true});
mkdirSync('stores');
const regions = {};
[...groups.keys()].sort().forEach((name, i) => {
  const gz = gzipSync(groups.get(name).sort().join('\n'), {level: 9});
  writeFileSync(`stores/${i}.gz`, gz);
  regions[name] = [i, groups.get(name).length, gz.length];
});
writeFileSync('stores/index.json', JSON.stringify({month, total: kept, regions}));
console.log(`기준 ${month}, 지역 ${groups.size}개, ${(Object.values(regions).reduce((a, r) => a + r[2], 0) / 1e6).toFixed(1)}MB`);
