// 검색 기록 DB(브라우저의 IndexedDB). 카카오 정책상 검색 결과 값(이름, 주소, 좌표 등)은 넣지 않는다.
//   {key, q: 검색어, region: 고른 지역, time: 검색한 시간(ms), places: 눌러 본 장소의 카카오 ID}
const DB = 'map-search', STORE = 'history';
export const MAX = 500;
export const historyKey = (q, region) => region + '|' + q;

let opened;
const open = () => opened ||= new Promise((ok, no) => {
  const r = indexedDB.open(DB, 1);
  r.onupgradeneeded = () => r.result.createObjectStore(STORE, {keyPath: 'key'}).createIndex('time', 'time');
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});

// work를 한 트랜잭션에서 실행하고, 끝난 뒤의 전체 기록을 최근 순으로 돌려준다.
async function run(work) {
  const tx = (await open()).transaction(STORE, 'readwrite'), store = tx.objectStore(STORE);
  return new Promise((ok, no) => {
    let list = [];
    const finish = () => {
      store.index('time').getAll().onsuccess = e => {
        const all = e.target.result.reverse();
        all.slice(MAX).forEach(h => store.delete(h.key));
        list = all.slice(0, MAX);
      };
    };
    tx.oncomplete = () => ok(list);
    tx.onerror = tx.onabort = () => no(tx.error);
    work(store, finish);
  });
}
const edit = (key, change) => run((store, finish) => {
  store.get(key).onsuccess = e => { const next = change(e.target.result); if (next) store.put(next); finish(); };
});

export const loadHistory = () => run((_, finish) => finish());
export const addHistory = (q, region) => edit(historyKey(q, region), old => ({key: historyKey(q, region), q, region, time: Date.now(), places: old?.places || []}));
export const addSeen = (key, id) => edit(key, old => old && !old.places.includes(id) && {...old, places: [...old.places, id]});
export const removeHistory = key => run((store, finish) => { store.delete(key); finish(); });
export const clearHistory = () => run((store, finish) => { store.clear(); finish(); });
