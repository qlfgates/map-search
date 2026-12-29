// 저장한 장소 목록. 카카오 정책상 검색 결과(이름, 주소, 좌표 등)는 기기에 저장할 수 없다.
// 그래서 장소 ID와 사용자가 입력한 검색어(q)만 저장하고, 보여 줄 때 카카오에서 다시 찾는다.
//   장소: {id: '12345', q: '교촌치킨', at: {lat: 37.5665, lng: 126.978}, near: true}
//     at은 저장할 때 사용자가 있던 위치(약 10m 단위), near는 가까운 순서로 받은 결과인지다. 같은 결과를 다시 찾는 데 쓴다.
//   주소: {id: 'addr:0:세종대로 110', q: '세종대로 110'}
//   카카오맵으로 바꾸기 전 OpenStreetMap에서 저장한 장소만 정보(p)를 함께 갖는다.
const KEY = 'map-search-saved-v2', OLD_KEY = 'map-search-saved';

const read = key => { try { const a = JSON.parse(localStorage.getItem(key)); return Array.isArray(a) ? a.filter(Boolean) : []; } catch { return []; } };

export function storeSaved(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list)); return true; } catch { return false; }
}

// 예전 형식에서 카카오 정보를 빼고 옮긴다.
function convert(p, i) {
  if (!Number.isFinite(p.lat) || !Number.isFinite(p.lng)) return null;
  const id = /place\.map\.kakao\.com\/(\d+)/.exec(p.web)?.[1];
  if (id) return {id, q: ''};
  if ('rank' in p || 'box' in p) return {id: 'osm:' + p.lat + ',' + p.lng, q: '', p: {name: p.name, addr: p.addr, lat: p.lat, lng: p.lng, kr: p.kr}};
  return {id: 'addr:0:' + i, q: ''};
}

export function loadSaved() {
  const list = read(KEY).filter(s => typeof s.id === 'string' && typeof s.q === 'string');
  const old = read(OLD_KEY).map(convert).filter(s => s && !list.some(x => x.id === s.id));
  const all = [...list, ...old];
  if (!old.length || storeSaved(all)) try { localStorage.removeItem(OLD_KEY); } catch { /* 저장소를 쓸 수 없음 */ }
  return all;
}

export const placeUrl = id => /^\d+$/.test(id) ? 'https://place.map.kakao.com/' + id : '';
