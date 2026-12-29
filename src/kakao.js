import {KAKAO_KEY} from './config.js';
import {byDistance, meters} from './distance.js';
import {inRegion, parseRegion, regionName} from './regions.js';

let sdk;
// 카카오맵 스크립트를 한 번만 불러온다.
export function loadKakao() {
  return sdk ??= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${encodeURIComponent(KAKAO_KEY)}&autoload=false&libraries=services`;
    s.onload = () => window.kakao.maps.load(ok);
    s.onerror = () => no(Error('sdk'));
    document.head.append(s);
  });
}

export const latLng = p => new window.kakao.maps.LatLng(p.lat, p.lng);

// 카카오 서비스 호출을 Promise로 바꾼다.
const call = start => new Promise((ok, no) => {
  const t = setTimeout(() => no(Error('timeout')), 9000), S = window.kakao.maps.services.Status;
  start((data, status, pages) => {
    clearTimeout(t);
    // 실패하면 문서와 달리 첫 번째 인자로 'ERROR'가 오고 status는 비어 있다.
    if (status !== S.OK && status !== S.ZERO_RESULT) return no(Error('kakao'));
    ok({data: status === S.OK ? data : [], more: status === S.OK && !!pages?.hasNextPage});
  });
});

// 주차장, 입구처럼 찾는 곳에 딸린 시설은 결과에서 뺀다. [시설 판별, 그 시설을 직접 찾는 검색어]
// '건대입구' 같은 동네 이름은 입구를 찾는 검색으로 보지 않는다.
// '스타벅스 서울대입구역점' 같은 가게가 빠지지 않도록 이름보다 카카오 분류를 기준으로 한다.
const EXTRAS = [
  [p => / > 주차장( > |$)/.test(p.kind) || /주차장\s?요금소\s?\d*$/.test(p.name), /주차|파킹|parking/i],
  [p => / > 입출구$/.test(p.kind), /((?<!대)입구|출구|입출구|[정후동서남북]문|게이트|gate|출국장|입국장|출발층|도착층)\s*\d*$/i],
  [p => / > 화장실$/.test(p.kind), /화장실/],
  [p => / > 매표소$/.test(p.kind), /매표/],
  [p => / > 교통시설$/.test(p.kind) && /승강장\s?\d*$/.test(p.name), /승강장|택시/],
  [p => /물품\s?보관함\s?\d*$/.test(p.name), /보관|락커/],
];
const isExtra = (p, q) => !isNamed(p, q) && EXTRAS.some(([is, wanted]) => is(p) && !wanted.test(q));

// at을 주면 그 위치에서 가까운 곳을 먼저 준다. 멀어도 이름이 잘 맞는 유명한 곳은 그대로 나온다.
// near도 주면 이름이 맞는 정도와 상관없이 가까운 순서로만 준다. all이면 딸린 시설도 빼지 않는다.
async function places(q, {bounds, at, near, all} = {}, page = 1) {
  const {data, more} = await call(cb => new window.kakao.maps.services.Places().keywordSearch(q, cb, {page, ...(bounds && {bounds}), ...(at && {location: latLng(at)}), ...(near && {sort: window.kakao.maps.services.SortBy.DISTANCE})}));
  const list = data.map(d => ({id: d.id, q, at, near, name: d.place_name, kind: d.category_name, addr: d.road_address_name || d.address_name, jibun: d.address_name, tel: d.phone, web: /^https?:\/\//.test(d.place_url) ? d.place_url : '', lat: +d.y, lng: +d.x, kr: true}))
    .filter(p => all || !isExtra(p, q));
  const next = more ? () => places(q, {bounds, at, near, all}, page + 1) : null;
  if (!list.length && next) return next();    // 한 쪽이 모두 빠졌으면 다음 쪽을 준다.
  return {
    page,
    capped: page === 3 && data.length === 15,    // 카카오가 주는 45곳을 모두 채웠다.
    more: next,
    list,
  };
}

async function addresses(q) {
  const {data} = await call(cb => new window.kakao.maps.services.Geocoder().addressSearch(q, cb));
  return {more: null, list: data.map((a, i) => {
    const road = a.road_address?.address_name, old = a.address?.address_name;
    return {id: `addr:${i}:${q}`, q, name: road || a.address_name, addr: road && old !== road ? old || '' : '', lat: +a.y, lng: +a.x, kr: true};
  })};
}

// 결과: {list, more}. more는 다음 페이지를 가져오는 함수이거나 null이다.
export async function searchPlaces(q, {bounds, at} = {}) {
  // '세종대로 110'처럼 주소로 보이면 주소부터, 아니면 장소부터 찾는다. 지도 범위 검색은 장소만 된다.
  const steps = bounds ? [places] : /(로|길|동|리|가)\s*\d/.test(q) ? [addresses, places] : [places, addresses];
  let error;
  for (const step of steps) {
    try {
      const r = await step(q, {bounds, at});
      if (r.list.length) return r;
    } catch (e) { console.warn(e); error = e; }
  }
  if (error) throw error;
  return {list: [], more: null};
}

export const isNamed = (p, q) => norm(p.name) === norm(q);

// 검색 결과 r을 at에서 가까운 순서로 바꾼다. anywhere: 지역이나 지도 범위를 정하지 않은 검색
export async function sortByDistance(q, r, at, anywhere) {
  if (!r.page || !r.list.length) return r;    // 주소 검색 결과
  // '카페'처럼 근처에서 찾는 말이면 카카오에서 가까운 순서로 다시 받는다.
  // '부산역'이나 '강남역 카페'에 그렇게 하면 이름이 비슷한 엉뚱한 곳이 나오므로, 잘 맞는 결과를 모두 받아 직접 정렬한다.
  if (anywhere && !r.list.some(p => isNamed(p, q)) && meters(r.list[0], at) < 3000) {
    const near = await places(q, {at, near: true});
    if (near.list.length) return near;
  }
  r = await allPages(r);
  return {...r, list: byDistance(r.list, at)};
}

// 남은 쪽을 모두 받아 하나로 합친다(카카오 한도인 45곳까지).
export async function allPages(r) {
  const list = [...r.list];
  while (r.more) { r = await r.more(); list.push(...r.list); }
  return {...r, list};
}

// 저장한 장소들을 같은 검색어로 다시 찾는다. 결과: {id: 장소 또는 null}
export async function findSaved(q, at, near, ids) {
  const out = Object.fromEntries(ids.map(id => [id, null]));
  if (!q) return out;
  const addrs = ids.filter(id => id.startsWith('addr:')), wanted = new Set(ids.filter(id => !id.startsWith('addr:')));
  if (addrs.length) {
    const {list} = await addresses(q);
    for (const id of addrs) if (list[+id.split(':')[1]]) out[id] = {...list[+id.split(':')[1]], id};
  }
  for (const how of near ? [{at, near, all: true}, {at, all: true}] : [{at, all: true}]) {
    let r = wanted.size ? await places(q, how) : null;
    while (r) {
      for (const p of r.list) if (wanted.delete(p.id)) out[p.id] = p;
      r = wanted.size && r.more ? await r.more() : null;
    }
  }
  return out;
}

const norm = t => (t || '').toLowerCase().replace(/[\s&·.,'-]/g, '');
const lastKind = p => (p.kind || '').split(' > ').pop();

// 검색 결과가 한 음식점 프랜차이즈로 보이면 그 이름을, 아니면 ''를 돌려준다.
// 카카오는 프랜차이즈의 마지막 분류에 브랜드 이름을 넣는다. 예: 음식점 > 치킨 > 교촌치킨
export function franchiseOf(q, list) {
  const count = {};
  for (const p of list) {
    const last = lastKind(p);
    if (p.kind?.startsWith('음식점 > ') && norm(p.name).includes(norm(last))) count[last] = (count[last] || 0) + 1;
  }
  const [brand, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0] || [];
  if (!brand || n < 3 || n < list.length * 0.5) return '';
  if (norm(brand).includes(norm(q))) return q;
  return norm(q).includes(norm(brand)) ? brand : '';
}

// 지역을 좁힌 결과로 프랜차이즈인지 알아본다. 매장이 두세 곳뿐이라 애매하면 전국 결과로 한 번 더 확인한다.
export async function franchiseIn(q, list) {
  const b = norm(q), maybe = list.some(p => p.kind?.startsWith('음식점 > ') && norm(lastKind(p)).includes(b));
  return franchiseOf(q, list) || (maybe ? franchiseOf(q, (await places(q)).list) : '');
}

// 한 지역의 프랜차이즈 매장을 찾는다. first는 이미 받아 둔 첫 쪽이다.
// 카카오는 검색 하나에 45곳까지만 주므로, 매장이 더 있을 수 있으면 full이 true다.
export async function searchFranchise(brand, region, first) {
  const known = parseRegion(region), name = known && regionName(known) + ' ';
  const b = norm(brand), here = p => name ? (p.jibun + ' ').startsWith(name) : inRegion(region, p.jibun), list = [];
  let r = first || await places(region + ' ' + brand);
  for (;;) {
    list.push(...r.list.filter(p => here(p) && p.kind?.startsWith('음식점') && (norm(p.name).includes(b) || norm(lastKind(p)).includes(b))));
    // 그 지역 매장이 먼저 나오고 이웃 지역이 뒤에 나온다. 이웃 지역만 있는 쪽부터는 더 부르지 않는다.
    if (!r.more || !r.list.some(here)) break;
    r = await r.more();
    if (r.capped && r.list.length && here(r.list.at(-1))) r.full = true;
  }
  return {list, full: !!r.full};
}
