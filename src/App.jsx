import {useEffect, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {RESULT_LEVEL, START} from './config.js';
import {byDistance} from './distance.js';
import {allPages, findSaved, franchiseIn, franchiseOf, isNamed, latLng, loadKakao, searchFranchise, searchPlaces, sortByDistance} from './kakao.js';
import HistoryList from './HistoryList.jsx';
import {addHistory, addSeen, clearHistory, historyKey, loadHistory, removeHistory} from './history.js';
import {currentPosition} from './position.js';
import {loadSaved, storeSaved} from './saved.js';
import {MAX_TERMS, readHash, splitTerms, writeHash} from './terms.js';
import {tabletOf} from './tablets.js';
import OutputMenu from './OutputMenu.jsx';
import Overlay from './Overlay.jsx';
import PlaceItem from './PlaceItem.jsx';
import PrintList from './PrintList.jsx';
import SavedMissing from './SavedMissing.jsx';
import RegionPicker from './RegionPicker.jsx';
import MapSwitch from './MapSwitch.jsx';
import {isAmbiguous, nextRegion, parseRegion, pickable, regionName} from './regions.js';

const summary = (q, r) => `‘${q}’ 검색 결과 ${r.list.length}곳${r.more || r.capped ? ' 이상' : ''}`;
const storeCount = (name, brand, r) => `${name} ‘${brand}’ 매장 ${r.list.length}곳${r.full ? ' (매장이 더 있을 수 있습니다. 지역을 더 좁히거나 지도를 확대해 ‘이 지역에서 다시 검색’을 눌러 보세요.)' : ''}`;

const local = {loadHistory, addHistory, addSeen, removeHistory, clearHistory, storeSaved};

// cloud: 로그인한 계정의 저장소. 없으면 이 브라우저에 저장한다.
export default function App({cloud, account, onSwitch}) {
  const store = cloud || local;
  const [map, setMap] = useState(null);
  const [input, setInput] = useState('');
  const [area, setArea] = useState('');           // 선택 상자에서 고른 지역
  const [query, setQuery] = useState('');
  const [making, setMaking] = useState(false);     // 이름·주소 엑셀을 만드는 중
  const [place, setPlace] = useState('');         // 지금 보고 있는 결과의 지역
  const [found, setFound] = useState({list: [], more: null});
  const [status, setStatus] = useState({text: '카카오맵을 불러오는 중…'});
  const [saved, setSaved] = useState(() => cloud ? cloud.saved : loadSaved());
  // 저장한 장소의 정보. 이번 방문 동안 화면에 보여 줄 때만 쓰고 저장하지 않는다. null은 찾지 못한 장소다.
  const [known, setKnown] = useState(() => Object.fromEntries(saved.filter(s => s.p).map(s => [s.id, s.p])));
  const [savedBad, setSavedBad] = useState(false);
  const [past, setPast] = useState([]);           // 검색 기록
  const [pastBad, setPastBad] = useState(false);
  const [pastKey, setPastKey] = useState('');     // 지금 보고 있는 결과의 검색 기록
  const [tab, setTab] = useState('results');
  const [active, setActive] = useState(null);
  const [here, setHere] = useState(null);
  const [me, setMe] = useState({text: '내 위치'});
  const [moved, setMoved] = useState(false);
  const [brand, setBrand] = useState('');         // 전국 매장을 볼 수 있는 프랜차이즈 이름
  const [region, setRegion] = useState(null);     // 매장 목록을 보고 있는 지역
  const [loadingMore, setLoadingMore] = useState(false);
  const mapBox = useRef(null), inputBox = useRef(null);
  const run = useRef(0);           // 가장 최근 검색 번호. 늦게 도착한 이전 검색 결과를 버린다.
  const quietUntil = useRef(0);    // 코드가 지도를 움직이는 동안에는 재검색 버튼을 띄우지 않는다.

  const quiet = () => { quietUntil.current = Date.now() + 800; };
  const goTo = (p, level, m = map) => { quiet(); m.setLevel(level); m.setCenter(latLng(p)); };

  useEffect(() => {
    let off = false, resize;
    loadKakao().then(() => {
      if (off) return;
      const {maps} = window.kakao, m = new maps.Map(mapBox.current, {center: latLng(START), level: START.level});
      m.addControl(new maps.ZoomControl(), maps.ControlPosition.RIGHT);
      const onMove = () => { if (Date.now() > quietUntil.current) setMoved(true); };
      maps.event.addListener(m, 'dragend', onMove);
      maps.event.addListener(m, 'zoom_changed', onMove);
      resize = new ResizeObserver(() => { const c = m.getCenter(); m.relayout(); m.setCenter(c); });
      resize.observe(mapBox.current);
      setMap(m);
      setStatus({text: '장소 이름이나 주소를 입력하면 지도에 표시됩니다.'});
      const [q, where] = readHash();
      if (q) search(q, {where, m, ask: false}); else if (where) setArea(pickable(where));
    }).catch(() => off || setStatus({text: '카카오맵을 불러오지 못했습니다. JavaScript 키, 등록한 도메인, 카카오맵 사용 설정을 확인해 주세요.', bad: true}));
    return () => { off = true; resize?.disconnect(); };
  }, []);

  // 검색 기록을 읽거나 고치고, 바뀐 목록을 화면에 반영한다.
  const keep = job => job.then(list => { setPast(list); setPastBad(false); }, () => setPastBad(true));
  useEffect(() => { keep(store.loadHistory()); }, []);
  // 다른 기기에서 바꾼 내용을 바로 반영한다.
  useEffect(() => cloud?.listen(next => { setSaved(next.saved); setPast(next.past); }), [cloud]);
  function record(q, place) { setPastKey(historyKey(q, place)); keep(store.addHistory(q, place)); }
  // 주소 검색 결과에는 카카오 장소 ID가 없어 남기지 않는다.
  function seen(p) { if (pastKey && tab === 'results' && /^\d+$/.test(p.id)) keep(store.addSeen(pastKey, p.id)); }

  // 저장 목록을 열면 아직 정보가 없는 장소를 카카오에서 차례로 다시 찾는다.
  useEffect(() => {
    if (tab !== 'saved' || !map) return;
    const groups = {}, all = {...known};
    for (const s of saved) if (s.p) all[s.id] = s.p; else if (known[s.id] === undefined) (groups[JSON.stringify([s.q, s.at, s.near])] ||= []).push(s.id);
    if (!Object.keys(groups).length) return;
    let off = false;
    (async () => {
      setSavedBad(false);
      for (const [key, ids] of Object.entries(groups)) {
        const [q, at, near] = JSON.parse(key);
        let r;
        try { r = await findSaved(q, at, near, ids); } catch { if (!off) setSavedBad(true); return; }
        if (off) return;
        Object.assign(all, r); setKnown(k => ({...k, ...r}));
      }
      fit(saved.map(s => all[s.id]).filter(Boolean));
    })();
    return () => { off = true; };
  }, [tab, map, saved]);

  // 지역을 고른 검색에 쓰는 내 위치. 이미 알거나 권한이 있을 때만 쓰고, 권한을 새로 묻지 않는다.
  async function knownPosition() {
    if (here) return here;
    const at = await currentPosition(false);
    if (at) setHere(at);
    return at;
  }

  // 위치를 알면 결과를 가까운 순서로 정렬한다. 지역을 고르지 않았으면 내 위치 둘레에서 찾는다.
  // where: 찾을 지역. 예전 공유 주소에는 '정자동'처럼 선택 상자에 없는 이름도 있다. inView: 고른 지역 대신 지금 보이는 지도 안에서 찾는다.
  async function search(text, {where = '', inView = false, m = map, ask = true} = {}) {
    const all = splitTerms(text), terms = all.slice(0, MAX_TERMS);
    let q = terms.join(', '), place = inView ? '' : where.trim();
    if (!m) return;
    if (!q && !place) { inputBox.current.focus(); return; }
    setInput(q);
    if (!inView) setArea(pickable(place));
    if (!q) { q = place; place = ''; }    // 지역만 적으면 그 지역을 찾는다.
    const mine = ++run.current, bounds = inView ? m.getBounds() : null, full = place ? place + ' ' + q : q;
    setQuery(q); setPlace(place); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false); setRegion(null);
    if (!inView) setBrand('');
    setPastKey('');
    setFound({list: [], more: null}); setStatus({text: `‘${full}’ 검색 중…`});
    let r, at, chain = '', stores = null;
    if (!place && !inView) {
      setStatus({text: '내 위치를 확인하는 중… 위치 권한을 물으면 ‘허용’을 눌러 주세요.'});
      at = await currentPosition(ask);
      if (mine !== run.current) return;
      if (at) setHere(at);
      setStatus({text: `‘${full}’ 검색 중…`});
    } else {
      at = await knownPosition();
      if (mine !== run.current) return;
    }
    const anywhere = !place && !inView;
    if (terms.length > 1) return searchMany(terms, {q, place, bounds, at, anywhere, inView, m, mine, cut: all.length > MAX_TERMS});
    try {
      r = await searchPlaces(full, {bounds, at: anywhere ? at : null});
      if (!inView) chain = place ? await franchiseIn(q, r.list) : franchiseOf(q, r.list);
      if (chain && place && mine === run.current) stores = await searchFranchise(chain, place, r);
      if (at && !stores?.list.length && mine === run.current) r = await sortByDistance(q, r, at, anywhere);
    } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 다시 검색해 주세요.', bad: true});
    if (!inView) { setBrand(chain); writeHash(q, place); if (r.list.length) record(q, place); }
    if (stores?.list.length) {
      const known = parseRegion(place);
      setRegion(known); setFound({list: byDistance(stores.list, at), more: null});
      setStatus({text: storeCount(known ? regionName(known) : place, chain, stores) + (at ? ' · 가까운 순' : '') + (isAmbiguous(place) ? ` 이름이 같은 지역이 여러 곳입니다. ‘서울 중구’처럼 시·도를 함께 적으면 정확합니다.` : '')});
      return fit(stores.list, m);
    }
    const note = !r.page ? '' : at ? ' · 가까운 순' : anywhere ? ' (위치 권한 허용시 거리순)' : '';
    setFound({...r, label: full, note});
    setStatus({text: stores ? `주소에 ‘${place}’이(가) 들어간 ‘${chain}’ 매장이 없어 가까운 매장을 보여 줍니다.`
      : r.list.length ? summary(full, r) + note : `‘${full}’에 맞는 장소가 없습니다. ${inView ? '지도를 넓히거나 ' : ''}이름을 줄이거나 도로명 주소로 검색해 보세요.`});
    if (r.list.length && !inView) {
      // 이름이 검색어와 같은 곳이 있으면 목록 순서와 상관없이 그곳을 먼저 보여 준다.
      const main = r.list.find(p => isNamed(p, q)) || r.list[0];
      setActive(main); goTo(main, RESULT_LEVEL, m);
    }
  }

  // 쉼표로 나눈 검색어를 하나씩 찾아 한 목록으로 합친다. 지역을 골랐으면 프랜차이즈는 그 지역 매장만 넣는다.
  async function searchMany(terms, {q, place, bounds, at, anywhere, inView, m, mine, cut}) {
    const parts = [], list = [];
    let failed = 0, chains = 0;
    for (const term of terms) {
      setStatus({text: `‘${term}’ 검색 중… (${parts.length + 1}/${terms.length})`});
      try {
        const full = place ? place + ' ' + term : term;
        let r = await searchPlaces(full, {bounds, at: anywhere ? at : null}), more;
        const chain = place && r.list.length ? await franchiseIn(term, r.list) : '';
        if (chain) {
          chains++;
          r = await searchFranchise(chain, place, r.page ? r : null);
          more = r.full;
        } else {
          r = await allPages(at ? await sortByDistance(term, r, at, anywhere) : r);
          more = r.capped;
        }
        list.push(...r.list.filter(p => !list.some(x => x.id === p.id)));
        parts.push(`‘${term}’ ${r.list.length ? r.list.length + '곳' + (more ? ' 이상' : '') : '없음'}`);
      } catch (e) { console.warn(e); failed++; parts.push(`‘${term}’ 연결 실패`); }
      if (mine !== run.current) return;
    }
    if (failed === terms.length) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 다시 검색해 주세요.', bad: true});
    const known = place ? parseRegion(place) : null, sorted = byDistance(list, at);
    if (!inView) { writeHash(q, place); if (list.length) record(q, place); }
    if (chains) setRegion(known);
    setFound({list: sorted, more: null});
    setStatus({text: (place ? (known ? regionName(known) : place) + ' ' : '') + parts.join(', ') + (!list.length ? '' : at ? ' · 가까운 순' : anywhere ? ' (위치 권한 허용시 거리순)' : '') + (cut ? ` · 한 번에 ${MAX_TERMS}개까지 검색합니다.` : '')});
    if (!list.length || inView) return;
    if (place) return fit(sorted, m);
    setActive(sorted[0]); goTo(sorted[0], RESULT_LEVEL, m);
  }

  // '다음 지역' 버튼. 검색어가 여러 개면 모두 다시 찾는다.
  const goRegion = next => brand ? showRegion(next) : search(query, {where: regionName(next)});

  // 선택 상자에서 지역을 골랐을 때. 검색어가 있으면 바로 찾고, 없으면 검색어를 기다린다.
  function pickRegion(next) {
    const text = input.trim();
    setArea(regionName(next));
    if (!text) return inputBox.current.focus();
    if (brand && text === query) showRegion(next); else search(text, {where: regionName(next)});
  }

  async function showRegion(next) {
    const mine = ++run.current, name = regionName(next);
    setInput(brand); setQuery(brand); setPlace(name); setRegion(next); setArea(name); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false);
    setPastKey(''); setFound({list: [], more: null}); setStatus({text: `${name}의 ‘${brand}’ 매장을 찾는 중…`});
    let r;
    const at = await knownPosition();
    if (mine !== run.current) return;
    try { r = await searchFranchise(brand, name); } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 지역을 다시 골라 주세요.', bad: true});
    writeHash(brand, name);
    if (r.list.length) record(brand, name);
    setFound({list: byDistance(r.list, at), more: null});
    setStatus({text: r.list.length ? storeCount(name, brand, r) + (at ? ' · 가까운 순' : '') : `${name}에는 ‘${brand}’ 매장이 검색되지 않습니다.`});
    fit(r.list);
  }

  // 다음 결과를 불러온다. toEnd면 남은 결과를 끝까지(카카오가 주는 45곳까지) 불러온다. 성공하면 전체 결과를 돌려준다.
  async function loadMore(toEnd) {
    const mine = run.current;
    let all = found;
    setLoadingMore(true);
    try {
      do {
        const r = await all.more();
        if (mine !== run.current) return null;
        all = {...all, list: [...all.list, ...r.list], more: r.more, capped: r.capped};
      } while (toEnd && all.more);
      // 바로 이어서 인쇄할 수 있도록 화면에 먼저 반영한다.
      flushSync(() => { setFound(all); setStatus({text: summary(found.label || query, all) + (found.note || '')}); });
      return all;
    } catch {
      if (mine === run.current) setStatus({text: '결과를 더 불러오지 못했습니다. 다시 눌러 주세요.', bad: true});
      return null;
    } finally {
      if (mine === run.current) setLoadingMore(false);
    }
  }
  // 인쇄와 엑셀은 '결과 더 보기'를 누르지 않았어도 전체 결과를 내보낸다.
  const allFound = async () => found.more ? loadMore(true) : found;
  async function print() { if (await allFound()) window.print(); }

  function select(p) { setActive(p); goTo(p, 3); seen(p); }

  function show(next) {
    if (next === 'saved' && savedBad) { setSavedBad(false); setSaved([...saved]); }
    setTab(next); setActive(null);
    if (next === 'past') return;
    fit(next === 'saved' ? saved.map(s => s.p || known[s.id]).filter(Boolean) : found.list);
  }

  function fit(ps, m = map) {
    if (!m || !ps.length) return;
    if (ps.length === 1) return goTo(ps[0], 3, m);
    const b = new window.kakao.maps.LatLngBounds();
    ps.forEach(p => b.extend(latLng(p)));
    quiet(); m.setBounds(b);
  }

  function update(next) {
    setSaved(next);
    if (cloud) cloud.storeSaved(next).catch(() => setSaved(cloud.saved)); else store.storeSaved(next);
  }
  const remove = id => update(saved.filter(s => s.id !== id));
  function toggle(p, id = p.id) {
    if (saved.some(s => s.id === id)) return remove(id);
    setKnown(k => ({...k, [id]: p}));
    const at = p.at && {lat: +p.at.lat.toFixed(4), lng: +p.at.lng.toFixed(4)};
    update([...saved, {id, q: p.q, ...(at && {at}), ...(p.near && {near: true})}]);
  }
  function rename(id, q) {
    setKnown(({[id]: _, ...rest}) => rest);
    update(saved.map(s => s.id === id ? {id, q} : s));
  }

  function locate() {
    if (!map) return;
    const fail = text => { setMe({text}); setTimeout(() => setMe({text: '내 위치'}), 3500); };
    if (!navigator.geolocation) return fail('위치를 지원하지 않는 브라우저');
    setMe({text: '위치 찾는 중…', busy: true});
    navigator.geolocation.getCurrentPosition(g => {
      const p = {lat: g.coords.latitude, lng: g.coords.longitude};
      setHere(p); setMe({text: '내 위치'});
      map.setLevel(4); map.setCenter(latLng(p));
    }, e => fail(e.code === 1 ? '위치 권한을 허용해 주세요' : '위치를 찾지 못했습니다'), {timeout: 10000, enableHighAccuracy: true});
  }

  async function excel() {
    const all = await allFound();
    if (!all) return;
    try {
      const {downloadExcel} = await import('./excel.js');
      downloadExcel(all.list, {query, region: place, date: new Date().toLocaleDateString('sv-SE')});
    } catch (e) { console.warn(e); window.alert('엑셀 파일을 만들지 못했습니다. 새로고침한 뒤 다시 눌러 주세요.'); }
  }

  // 이름과 주소가 든 엑셀. 카카오 결과가 아니라 정부 상가 정보에서 같은 검색어와 지역으로 다시 찾는다.
  async function storesExcel() {
    const terms = splitTerms(query).slice(0, MAX_TERMS), area = place, say = t => window.alert(t);
    setMaking(true);
    try {
      const [{openStores, planStores, searchStores, MAX_ROWS}, {downloadStores}] = await Promise.all([import('./stores.js'), import('./excel.js')]);
      const index = await openStores();
      if (!index) return say('이름·주소 엑셀은 아직 준비하고 있습니다. 정부 상가 정보를 받아야 쓸 수 있습니다.');
      const plan = planStores(index, area);
      if (!plan) return say('위의 상자에서 지역을 고른 뒤 다시 눌러 주세요.');
      if (plan.bytes > 5e6 && !window.confirm(`${area || '전국'} 자료 약 ${Math.round(plan.bytes / 1e6)}MB를 내려받아 찾습니다. 계속할까요?${area ? '' : '\n지역을 고르면 더 빠릅니다.'}`)) return;
      const list = await searchStores(index, plan, terms);
      if (!list.length) return say(`정부 상가 정보에서 ${area || '전국'} ‘${terms.join(', ')}’에 맞는 가게를 찾지 못했습니다.\n가게 이름이나 업종만 적어 검색해 보세요.`);
      if (list.length > MAX_ROWS) say(`${list.length.toLocaleString()}곳 가운데 앞의 ${MAX_ROWS.toLocaleString()}곳만 넣습니다. 지역을 고르면 모두 받을 수 있습니다.`);
      downloadStores(list.slice(0, MAX_ROWS), {date: new Date().toLocaleDateString('sv-SE'), month: index.month});
    } catch (e) {
      console.warn(e); say('엑셀 파일을 만들지 못했습니다. 잠시 뒤 다시 눌러 주세요.');
    } finally { setMaking(false); }
  }

  const inSaved = tab === 'saved', inPast = tab === 'past', inResults = tab === 'results';
  const seenIds = new Set(past.find(h => h.key === pastKey)?.places), savedIds = new Set(saved.map(s => s.id));
  // 목록의 한 줄: 장소 정보(p)와 저장 기록(s). 저장한 장소는 다시 불러오기 전이면 p가 없다.
  const rows = (inSaved ? saved.map(s => ({s, p: s.p || known[s.id]})) : found.list.map(p => ({p}))).map(r => ({...r, t: r.p && tabletOf(r.p)}));
  const waiting = saved.some(s => !s.p && known[s.id] === undefined);
  const after = region && nextRegion(region);
  const message = inPast ? {text: pastBad ? cloud ? '검색 기록을 계정에 저장하지 못했습니다. 인터넷 연결을 확인해 주세요.' : '이 브라우저에서는 검색 기록을 저장할 수 없습니다. 시크릿 모드인지 확인해 주세요.' : past.length ? '누르면 같은 조건으로 다시 검색합니다. ' + (cloud ? '기록은 내 계정에 남습니다.' : '기록은 이 브라우저에만 남습니다.') : '아직 검색 기록이 없습니다.', bad: pastBad}
    : !inSaved ? status : savedBad ? {text: '저장한 장소를 불러오지 못했습니다. 잠시 뒤 이 탭을 다시 열어 주세요.', bad: true}
    : {text: saved.length ? (waiting ? '저장한 장소를 불러오는 중…' : `${cloud ? '내 계정' : '이 브라우저'}에 저장한 장소입니다.`) : '저장한 장소가 없습니다. 검색 결과에서 ‘저장’을 누르세요.'};

  return (
    <>
      <header>
        <form id="form" role="search" onSubmit={e => { e.preventDefault(); search(input, {where: area}); }}>
          <div className="top">
            <h1>검색</h1>
            <div className="field">
            <input id="q" ref={inputBox} type="search" value={input} onChange={e => setInput(e.target.value)} placeholder="장소 이름 또는 주소" aria-label="장소 이름 또는 주소" autoComplete="off" maxLength={200} />
            <button id="go">검색</button>
            </div>
          </div>
          <RegionPicker area={area} onArea={setArea} onPick={pickRegion} />
        </form>
      </header>
      <aside>
        <nav>
          <button id="tabR" type="button" aria-pressed={inResults} onClick={() => show('results')}>검색 결과</button>
          <button id="tabS" type="button" aria-pressed={inSaved} onClick={() => show('saved')}>저장한 장소{saved.length ? ` ${saved.length}` : ''}</button>
          <button id="tabP" type="button" aria-pressed={inPast} onClick={() => show('past')}>최근 검색</button>
        </nav>
        <p id="msg" role="status" className={message.bad ? 'err' : ''}>{message.text}</p>
        <ul id="list">
          {inPast ? <HistoryList list={past} onPick={h => search(h.q, {where: h.region})} onRemove={key => keep(store.removeHistory(key))} /> : rows.map(({p, s, t}, i) => p
            ? <PlaceItem key={(s?.id || p.id) + (inSaved ? '' : i)} p={p} tablet={t} no={i + 1} active={p === active} saved={savedIds.has(s?.id || p.id)} inSaved={inSaved} seen={inResults && seenIds.has(p.id)} here={here} onSelect={() => select(p)} onToggle={() => toggle(p, s?.id)} onOpen={() => seen(p)} />
            : <SavedMissing key={s.id} s={s} no={i + 1} loading={p === undefined} bad={savedBad} onRename={q => rename(s.id, q)} onRemove={() => remove(s.id)} />)}
        </ul>
        {inPast && past.length > 0 && <button id="wipe" type="button" onClick={() => window.confirm('검색 기록을 모두 지울까요?') && keep(store.clearHistory())}>검색 기록 전체 삭제</button>}
        {inResults && found.more && <button id="more" type="button" disabled={loadingMore} onClick={() => loadMore()}>{loadingMore ? '불러오는 중…' : '결과 더 보기'}</button>}
        {inResults && after && <button id="next" type="button" onClick={() => goRegion(after)}>다음 지역: {regionName(after)}</button>}
        {account && !(inResults && found.list.length) && <p id="account">{account.name} <button type="button" onClick={account.logout}>로그아웃</button></p>}
      </aside>
      <main>
        <div id="map" ref={mapBox} role="region" aria-label="지도" />
        {inResults && found.list.length > 0 && <OutputMenu busy={loadingMore || making} onPrint={print} onStores={storesExcel} onExcel={excel} />}
        {moved && query && !inSaved && <button id="area" className="tool" type="button" onClick={() => search(input || query, {inView: true})}>이 지역에서 다시 검색</button>}
        <MapSwitch now="kakao" onSwitch={() => { writeHash(input.trim(), area); onSwitch(); }} />
        <button id="me" className="tool" type="button" disabled={me.busy} onClick={locate}>{me.text}</button>
      </main>
      {inResults && found.list.length > 0 && <PrintList title={status.text} list={found.list} here={here} />}
      {map && rows.map(({p}, i) => p && (
        <Overlay key={p.id + i} map={map} lat={p.lat} lng={p.lng} x={0} y={1} z={p === active ? 1000 : 100 - i}>
          <button type="button" className={p === active ? 'pin on' : 'pin'} title={p.name} onClick={() => select(p)}>{i + 1}</button>
        </Overlay>
      ))}
      {map && active && rows.some(r => r.p === active) && (
        <Overlay key={'pop' + active.id} map={map} lat={active.lat} lng={active.lng} y={1} z={2000}>
          <div className="pop"><b>{active.name}</b>{tabletOf(active) && <span className="t">T존재</span>}<br />{active.addr}</div>
        </Overlay>
      )}
      {map && here && <Overlay map={map} lat={here.lat} lng={here.lng}><div className="here" title="내 위치" /></Overlay>}
    </>
  );
}
