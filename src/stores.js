import {gunzipSync, strFromU8} from 'fflate';
import {findSido, parseRegion, regionName} from './regions.js';

// 정부 상가 정보에서 이름과 주소를 찾는다. 카카오 검색 결과는 쓰지 않는다.
// 자료는 .github/workflows/stores.yml이 분기마다 받아 사이트의 stores/에 지역별로 넣는다.
export const MAX_ROWS = 50000;
const key = t => t.replace(/[\s·.\-()]/g, '').toLowerCase();

export async function openStores() {
  const res = await fetch('stores/index.json', {cache: 'no-cache'});
  if (res.status === 404) return null; // 아직 자료를 받지 않았다.
  if (!res.ok) throw Error('stores ' + res.status);
  return res.json();
}

// 고른 지역에 필요한 파일들. 지역이 비어 있으면 전국이다.
export function planStores(index, place) {
  const r = place ? parseRegion(place) : null, sido = r?.sido || findSido(place);
  if (place && !sido) return null;
  const names = r ? [regionName({sido: r.sido, gu: r.gu}), `${r.sido} *`] : Object.keys(index.regions).filter(n => !sido || n === sido || n.startsWith(sido + ' '));
  const files = names.filter(n => index.regions[n]).map(n => ({name: n, file: index.regions[n][0]}));
  return {files, region: r, bytes: names.reduce((a, n) => a + (index.regions[n]?.[2] || 0), 0)};
}

// 상호명이나 업종에 검색어가 들어 있는 가게를 [검색어, 상호명, 지점명, 업종, 도로명주소, 지번주소]로 모은다.
export async function searchStores(index, plan, terms, onStep = () => {}) {
  const wanted = terms.map(t => [t, key(t)]).filter(([, k]) => k), {region} = plan;
  const queue = plan.files.map((f, i) => ({...f, i})), out = [];
  let done = 0;
  await Promise.all(Array.from({length: 6}, async () => {
    for (let f; (f = queue.shift());) {
      const res = await fetch(`stores/${f.file}.gz?${index.month}`);
      if (!res.ok) throw Error('stores ' + res.status);
      const rows = strFromU8(gunzipSync(new Uint8Array(await res.arrayBuffer()))).split('\n'), hit = [];
      for (const line of rows) {
        const c = line.split('\t'), words = c[4].split(' ');
        if (region?.dong && !words.includes(region.dong)) continue;
        // 시·군·구를 정하지 못한 곳은 주소에 그 이름이 있을 때만 넣는다.
        if (region && f.name.endsWith(' *') && !region.gu.split(' ').every(w => words.includes(w))) continue;
        const name = key(c[0] + c[1]), kind = key(c[2]), t = wanted.find(([, k]) => name.includes(k) || kind.includes(k));
        if (t) hit.push([t[0], ...c]);
      }
      out[f.i] = hit;
      onStep(++done, plan.files.length);
    }
  }));
  const order = terms.map(String);
  return out.flat().sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0]));
}
