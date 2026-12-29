// 로그인한 계정의 저장한 장소와 검색 기록. Firestore의 users/{uid} 문서 하나에 둔다.
//   saved: {장소 ID: {q, at?, near?, p?, time}},  history: {지역|검색어: {q, region, time, places}}
// 카카오 정책상 이름, 주소, 좌표 같은 검색 결과 값은 넣지 않는다(saved.js, history.js와 같다).
import {deleteField, doc, onSnapshot, setDoc} from 'firebase/firestore';
import {PREVIEW} from './config.js';
import {db} from './firebase.js';
import {MAX, clearHistory as clearLocalHistory, historyKey, loadHistory as loadLocalHistory} from './history.js';
import {loadSaved as loadLocalSaved, storeSaved as storeLocalSaved} from './saved.js';

const same = (a, b) => JSON.stringify([a.q, a.at, a.near]) === JSON.stringify([b.q, b.at, b.near]);
const entry = ({id, ...rest}, time) => ({...rest, time});

// 계정 문서를 읽고, 바뀔 때마다 onChange를 부른다. 첫 내용을 받으면 저장소를 돌려준다.
export function openCloud(uid, onError) {
  const ref = doc(db, 'users', uid);
  let data = {}, listener = null, off;
  const saved = () => Object.entries(data.saved || {}).sort((a, b) => a[1].time - b[1].time).map(([id, {time, ...s}]) => ({id, ...s}));
  const past = () => Object.entries(data.history || {}).map(([key, h]) => ({key, ...h})).sort((a, b) => b.time - a.time);
  const write = patch => setDoc(ref, patch, {merge: true});
  const writeHistory = async change => { if (Object.keys(change).length) await write({history: change}); return past(); };
  const strip = ({key, ...h}) => h;

  const store = {
    get saved() { return saved(); },
    listen(fn) { listener = fn; return () => { listener = null; }; },
    close: () => off(),
    // 바뀐 장소만 쓴다. 다른 기기에서 동시에 저장한 장소를 지우지 않기 위해서다.
    async storeSaved(next) {
      const now = saved(), change = {};
      next.forEach((s, i) => { const old = now.find(x => x.id === s.id); if (!old || !same(old, s)) change[s.id] = {...entry(s, data.saved?.[s.id]?.time ?? Date.now() + i), ...(old && !s.at && {at: deleteField()}), ...(old && !s.near && {near: deleteField()})}; });
      now.forEach(s => { if (!next.some(x => x.id === s.id)) change[s.id] = deleteField(); });
      if (Object.keys(change).length) await write({saved: change});
    },
    loadHistory: async () => past(),
    addHistory(q, region) {
      const key = historyKey(q, region), change = {[key]: {q, region, time: Date.now(), places: data.history?.[key]?.places || []}};
      past().filter(h => h.key !== key).slice(MAX - 1).forEach(h => { change[h.key] = deleteField(); });
      return writeHistory(change);
    },
    addSeen(key, id) {
      const old = data.history?.[key];
      return writeHistory(old && !old.places.includes(id) ? {[key]: {places: [...old.places, id]}} : {});
    },
    removeHistory: key => writeHistory({[key]: deleteField()}),
    clearHistory: () => writeHistory(Object.fromEntries(past().map(h => [h.key, deleteField()]))),
  };

  // 로그인 기능이 생기기 전 이 브라우저에 남긴 것을 계정으로 옮기고, 브라우저에서는 지운다.
  async function moveLocal() {
    const list = loadLocalSaved(), old = await loadLocalHistory().catch(() => []), patch = {};
    const places = list.filter(s => !data.saved?.[s.id]), hist = old.filter(h => !data.history?.[h.key]);
    if (places.length) patch.saved = Object.fromEntries(places.map((s, i) => [s.id, entry(s, Date.now() + i)]));
    if (hist.length) patch.history = Object.fromEntries(hist.map(h => [h.key, strip(h)]));
    if (Object.keys(patch).length) await write(patch);
    if (PREVIEW && import.meta.env.MODE !== 'emulator') return;    // 시험하는 동안은 로그인 없는 화면에서도 계속 쓰도록 복사만 한다.
    if (list.length) storeLocalSaved([]);
    if (old.length) await clearLocalHistory();
  }

  return new Promise((ok, no) => {
    let ready = false;
    off = onSnapshot(ref, async snap => {
      data = snap.data() || {};
      if (ready) return listener?.({saved: saved(), past: past()});
      if (snap.metadata.fromCache) return;    // 연결되지 않아 비어 보이는 첫 내용은 쓰지 않는다.
      ready = true;
      try { await moveLocal(); } catch (e) { console.warn(e); }
      ok(store);
    }, e => { ready ? onError(e) : no(e); });
  });
}
