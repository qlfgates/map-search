// 키오스크·테이블오더가 있는 매장인지 알려 준다.
// 1) 사용자가 직접 확인해 기록한 내용  2) 티오더가 공개한 설치 매장 자료. 기록이 항상 우선한다.
import TORDER from './torder.js';
import {addressKey, digest, plain} from './tablet-match.js';

const MAP_URL = 'https://www.torder.com/interview/post/rescene-torder-map';
const stores = new Set(TORDER.split(' '));

// 티오더 도입 사례로 소개된 매장: [이름, 지역, 글 주소의 끝부분]
const CASES = [
  ['어반스푼', '강남구', 'ceo-story-t-able-02'], ['육수정', '영등포구', 'ceo-story-t-able-03'], ['더티프라이', '구로구', 'ceo-story-t-able-04'],
  ['LP바제플린', '서초구', 'ceo-story-t-able-06'], ['김밥처럼', '영등포구', 'ceo-story-t-able-07'], ['소나기', '하남시', 'ceo-story-t-able-08'],
  ['구김살', '송파구', 'ceo-story-t-able-09'], ['냉삼짚', '구로구', 'ceo-story-t-able-10'], ['자미더홍', '종로구', 'ceo-story-t-able-11'],
  ['일삼육고깃집', '부산 강서구', 'campaign-transferorder-01'], ['외암파전상전', '아산시', 'campaign-transferorder-02'],
  ['까몬인계점', '수원시', 'campaign-transferorder-03'], ['쿠로코식당', '마포구', 'campaign-transferorder-04'],
  ['아베크청담', '강남구', 'torder-installation-case-02'], ['맛나감자탕계룡본점', '계룡시', 'torder-installation-case-07'],
  ['더하고부대찌개', '계룡시', 'torder-installation-case-08'], ['엉클조소시지신사', '강남구', 'torder-installation-case-10'],
].map(([name, area, page]) => ({name: plain(name), area, url: 'https://www.torder.com/interview/post/' + page}));

// 공개 자료에 있는 매장이면 출처 주소를, 아니면 ''를 돌려준다.
function published(p) {
  const name = plain(p.name), at = addressKey(p.addr);
  if (!p.kind?.startsWith('음식점')) return '';
  const hit = CASES.find(c => name.startsWith(c.name) && ` ${p.jibun} `.includes(` ${c.area} `));
  if (hit) return hit.url;
  // 같은 주소에서 자료의 매장 이름 첫 두 글자가 이 매장 이름 앞부분에 있으면 같은 곳으로 본다.
  // 뒤쪽은 보지 않는다. 한 쇼핑몰의 매장들은 끝이 모두 '수원점'처럼 같을 수 있다.
  for (let i = 0; at && i < 3 && i < name.length - 1; i++) if (stores.has(digest(at + '|' + name.slice(i, i + 2)))) return MAP_URL;
  return '';
}

export const TYPES = [['kiosk', '키오스크'], ['order', '테이블오더'], ['none', '없음']];

// 결과: {has: 있는지, mine: 직접 기록인지, url: 공개 자료 주소}
export function tabletOf(p, notes) {
  const note = notes[p.id];
  if (note) return {has: note !== 'none', mine: true};
  const url = published(p);
  return {has: !!url, url};
}

// 기록을 한 번 누른 뒤의 값. 키오스크와 테이블오더는 함께 고를 수 있고, 다시 누르면 지워진다.
export function pickNote(old, type) {
  if (type === 'none') return old === 'none' ? '' : 'none';
  const now = new Set((old || '').split('+').filter(t => t && t !== 'none'));
  now.has(type) ? now.delete(type) : now.add(type);
  return [...now].sort().join('+');
}

// 기록은 이 브라우저에만 {카카오 장소 ID: 'kiosk', 'order', 'kiosk+order' 또는 'none'}으로 남긴다.
// 카카오 정책상 이름, 주소 같은 검색 결과 값은 넣지 않는다.
const KEY = 'map-search-tablets';
export function loadNotes() {
  try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; }
}
export function storeNotes(notes) {
  try { localStorage.setItem(KEY, JSON.stringify(notes)); return true; } catch { return false; }
}
