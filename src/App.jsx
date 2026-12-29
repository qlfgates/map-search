import {useEffect, useRef, useState} from 'react';
import {START} from './config.js';
import {findSaved, franchiseOf, latLng, loadKakao, searchFranchise, searchPlaces} from './kakao.js';
import {currentPosition} from './position.js';
import {loadSaved, storeSaved} from './saved.js';
import Overlay from './Overlay.jsx';
import PlaceItem from './PlaceItem.jsx';
import SavedMissing from './SavedMissing.jsx';
import RegionPicker from './RegionPicker.jsx';
import {ALL_REGIONS, findRegion, isAmbiguous, regionName} from './regions.js';

const summary = (q, r) => `‘${q}’ 검색 결과 ${r.list.length}곳${r.more ? ' 이상' : ''}`;
// 주소창의 #검색어&r=지역
const readHash = () => { try { return location.hash.slice(1).split('&r=').map(decodeURIComponent); } catch { return []; } };
const writeHash = (q, area) => history.replaceState(null, '', '#' + encodeURIComponent(q) + (area ? '&r=' + encodeURIComponent(area) : ''));
const storeCount = (name, brand, r) => `${name} ‘${brand}’ 매장 ${r.list.length}곳${r.full ? ' (매장이 더 있을 수 있습니다. 지역을 더 좁히거나 지도를 확대해 ‘이 지역에서 다시 검색’을 눌러 보세요.)' : ''}`;

export default function App() {
  const [map, setMap] = useState(null);
  const [input, setInput] = useState('');
  const [area, setArea] = useState('');           // '지역' 칸에 적은 글
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({list: [], more: null});
  const [status, setStatus] = useState({text: '카카오맵을 불러오는 중…'});
  const [saved, setSaved] = useState(loadSaved);
  // 저장한 장소의 정보. 이번 방문 동안 화면에 보여 줄 때만 쓰고 저장하지 않는다. null은 찾지 못한 장소다.
  const [known, setKnown] = useState(() => Object.fromEntries(saved.filter(s => s.p).map(s => [s.id, s.p])));
  const [savedBad, setSavedBad] = useState(false);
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
      if (q) search(q, {where, m, ask: false});
    }).catch(() => off || setStatus({text: '카카오맵을 불러오지 못했습니다. JavaScript 키, 등록한 도메인, 카카오맵 사용 설정을 확인해 주세요.', bad: true}));
    return () => { off = true; resize?.disconnect(); };
  }, []);

  // 저장 목록을 열면 아직 정보가 없는 장소를 카카오에서 차례로 다시 찾는다.
  useEffect(() => {
    if (tab !== 'saved' || !map) return;
    const groups = {}, all = {...known};
    for (const s of saved) if (known[s.id] === undefined) (groups[JSON.stringify([s.q, s.at])] ||= []).push(s.id);
    if (!Object.keys(groups).length) return;
    let off = false;
    (async () => {
      setSavedBad(false);
      for (const [key, ids] of Object.entries(groups)) {
        const [q, at] = JSON.parse(key);
        let r;
        try { r = await findSaved(q, at, ids); } catch { if (!off) setSavedBad(true); return; }
        if (off) return;
        Object.assign(all, r); setKnown(k => ({...k, ...r}));
      }
      fit(saved.map(s => all[s.id]).filter(Boolean));
    })();
    return () => { off = true; };
  }, [tab, map, saved]);

  // 지역 칸이 비어 있으면 내 위치에서 가까운 곳을 우선한다.
  // where: 지역 칸의 글. inView: 지역 칸 대신 지금 보이는 지도 안에서 찾는다.
  async function search(text, {where = '', inView = false, m = map, ask = true} = {}) {
    let q = text.trim(), place = inView ? '' : where.trim();
    if (!m) return;
    if (!q && !place) { inputBox.current.focus(); return; }
    setInput(q);
    if (!inView) setArea(place);
    if (!q) { q = place; place = ''; }    // 지역만 적으면 그 지역을 찾는다.
    const mine = ++run.current, bounds = inView ? m.getBounds() : null, full = place ? place + ' ' + q : q;
    setQuery(q); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false); setRegion(null);
    if (!inView) setBrand('');
    setFound({list: [], more: null}); setStatus({text: `‘${full}’ 검색 중…`});
    let r, at, chain = '', stores = null;
    if (!place && !inView) {
      setStatus({text: '내 위치를 확인하는 중… 위치 권한을 물으면 ‘허용’을 눌러 주세요.'});
      at = await currentPosition(ask);
      if (mine !== run.current) return;
      if (at) setHere(at);
      setStatus({text: `‘${full}’ 검색 중…`});
    }
    try {
      r = await searchPlaces(full, {bounds, at});
      if (!inView) chain = franchiseOf(q, r.list);
      if (chain && place && mine === run.current) stores = await searchFranchise(chain, place, r);
    } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 다시 검색해 주세요.', bad: true});
    if (!inView) { setBrand(chain); writeHash(q, place); }
    if (stores?.list.length) {
      const known = findRegion(place);
      setRegion(known); setFound({list: stores.list, more: null});
      setStatus({text: storeCount(known ? regionName(known) : place, chain, stores) + (isAmbiguous(place) ? ` 이름이 같은 지역이 여러 곳입니다. ‘서울 중구’처럼 시·도를 함께 적으면 정확합니다.` : '')});
      return fit(stores.list, m);
    }
    const note = !r.page || place || inView ? '' : at ? ' (내 위치 우선)' : ' (위치 권한을 허용하면 가까운 곳부터 보여 줍니다)';
    setFound({...r, label: full, note});
    setStatus({text: stores ? `주소에 ‘${place}’이(가) 들어간 ‘${chain}’ 매장이 없어 가까운 매장을 보여 줍니다.`
      : r.list.length ? summary(full, r) + note : `‘${full}’에 맞는 장소가 없습니다. ${inView ? '지도를 넓히거나 ' : ''}이름을 줄이거나 도로명 주소로 검색해 보세요.`});
    if (r.list.length && !inView) { setActive(r.list[0]); goTo(r.list[0], 3, m); }
  }

  // 선택 상자에서 지역을 골랐을 때. 검색어가 있으면 바로 찾고, 없으면 검색어를 기다린다.
  function pickRegion(next) {
    const text = input.trim();
    setArea(regionName(next));
    if (!text) return inputBox.current.focus();
    if (brand && text === query) showRegion(next); else search(text, {where: regionName(next)});
  }

  async function showRegion(next) {
    const mine = ++run.current, name = regionName(next);
    setInput(brand); setQuery(brand); setRegion(next); setArea(name); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false);
    setFound({list: [], more: null}); setStatus({text: `${name}의 ‘${brand}’ 매장을 찾는 중…`});
    let r;
    try { r = await searchFranchise(brand, name); } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 지역을 다시 골라 주세요.', bad: true});
    writeHash(brand, name);
    setFound({list: r.list, more: null});
    setStatus({text: r.list.length ? storeCount(name, brand, r) : `${name}에는 ‘${brand}’ 매장이 검색되지 않습니다.`});
    fit(r.list);
  }

  async function loadMore() {
    const mine = run.current;
    setLoadingMore(true);
    try {
      const r = await found.more();
      if (mine !== run.current) return;
      const all = {...found, list: [...found.list, ...r.list], more: r.more};
      setFound(all); setStatus({text: summary(found.label || query, all) + (found.note || '')});
    } catch {
      if (mine === run.current) setStatus({text: '결과를 더 불러오지 못했습니다. 다시 눌러 주세요.', bad: true});
    } finally {
      if (mine === run.current) setLoadingMore(false);
    }
  }

  function select(p) { setActive(p); goTo(p, 3); }

  function show(next) {
    if (next === 'saved' && savedBad) { setSavedBad(false); setSaved([...saved]); }
    setTab(next); setActive(null);
    fit(next === 'saved' ? saved.map(s => known[s.id]).filter(Boolean) : found.list);
  }

  function fit(ps, m = map) {
    if (!m || !ps.length) return;
    if (ps.length === 1) return goTo(ps[0], 3, m);
    const b = new window.kakao.maps.LatLngBounds();
    ps.forEach(p => b.extend(latLng(p)));
    quiet(); m.setBounds(b);
  }

  function update(next) { setSaved(next); storeSaved(next); }
  const remove = id => update(saved.filter(s => s.id !== id));
  function toggle(p, id = p.id) {
    if (saved.some(s => s.id === id)) return remove(id);
    setKnown(k => ({...k, [id]: p}));
    const at = p.at && {lat: +p.at.lat.toFixed(2), lng: +p.at.lng.toFixed(2)};
    update([...saved, {id, q: p.q, ...(at && {at})}]);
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

  const inSaved = tab === 'saved', savedIds = new Set(saved.map(s => s.id));
  // 목록의 한 줄: 장소 정보(p)와 저장 기록(s). 저장한 장소는 다시 불러오기 전이면 p가 없다.
  const rows = inSaved ? saved.map(s => ({s, p: known[s.id]})) : found.list.map(p => ({p}));
  const waiting = saved.some(s => known[s.id] === undefined);
  const after = region && ALL_REGIONS[ALL_REGIONS.findIndex(r => r.sido === region.sido && r.gu === region.gu) + 1];
  const message = !inSaved ? status : savedBad ? {text: '저장한 장소를 불러오지 못했습니다. 잠시 뒤 이 탭을 다시 열어 주세요.', bad: true}
    : {text: saved.length ? (waiting ? '저장한 장소를 불러오는 중…' : '이 브라우저에 저장한 장소입니다.') : '저장한 장소가 없습니다. 검색 결과에서 ‘저장’을 누르세요.'};

  return (
    <>
      <header>
        <h1>장소 지도 검색</h1>
        <form id="form" role="search" onSubmit={e => { e.preventDefault(); search(input, {where: area}); }}>
          <div className="field">
          <input id="q" ref={inputBox} type="search" value={input} onChange={e => setInput(e.target.value)} placeholder="장소 이름 또는 주소" aria-label="장소 이름 또는 주소" autoComplete="off" maxLength={200} />
          <button id="go">검색</button>
          </div>
          <div className="field">
            <label htmlFor="where">지역</label>
            <input id="where" type="search" value={area} onChange={e => setArea(e.target.value)} list="regions" placeholder="예: 강남구, 분당, 제주시" autoComplete="off" maxLength={50} />
          </div>
          <datalist id="regions">{ALL_REGIONS.map(r => <option key={regionName(r)} value={regionName(r)} />)}</datalist>
          <RegionPicker area={area} onArea={setArea} onPick={pickRegion} />
        </form>
      </header>
      <aside>
        <nav>
          <button id="tabR" type="button" aria-pressed={!inSaved} onClick={() => show('results')}>검색 결과</button>
          <button id="tabS" type="button" aria-pressed={inSaved} onClick={() => show('saved')}>저장한 장소{saved.length ? ` ${saved.length}` : ''}</button>
        </nav>
        <p id="msg" role="status" className={message.bad ? 'err' : ''}>{message.text}</p>
        <ul id="list">
          {rows.map(({p, s}, i) => p
            ? <PlaceItem key={(s?.id || p.id) + (inSaved ? '' : i)} p={p} no={i + 1} active={p === active} saved={savedIds.has(s?.id || p.id)} inSaved={inSaved} here={here} onSelect={() => select(p)} onToggle={() => toggle(p, s?.id)} />
            : <SavedMissing key={s.id} s={s} no={i + 1} loading={p === undefined} bad={savedBad} onRename={q => rename(s.id, q)} onRemove={() => remove(s.id)} />)}
        </ul>
        {!inSaved && found.more && <button id="more" type="button" disabled={loadingMore} onClick={loadMore}>{loadingMore ? '불러오는 중…' : '결과 더 보기'}</button>}
        {!inSaved && after && <button id="next" type="button" onClick={() => showRegion(after)}>다음 지역: {regionName(after)}</button>}
      </aside>
      <main>
        <div id="map" ref={mapBox} role="region" aria-label="지도" />
        {moved && query && !inSaved && <button id="area" className="tool" type="button" onClick={() => search(input || query, {inView: true})}>이 지역에서 다시 검색</button>}
        <button id="me" className="tool" type="button" disabled={me.busy} onClick={locate}>{me.text}</button>
      </main>
      {map && rows.map(({p}, i) => p && (
        <Overlay key={p.id + i} map={map} lat={p.lat} lng={p.lng} x={0} y={1} z={p === active ? 1000 : 100 - i}>
          <button type="button" className={p === active ? 'pin on' : 'pin'} title={p.name} onClick={() => select(p)}>{i + 1}</button>
        </Overlay>
      ))}
      {map && active && rows.some(r => r.p === active) && (
        <Overlay key={'pop' + active.id} map={map} lat={active.lat} lng={active.lng} y={1} z={2000}>
          <div className="pop"><b>{active.name}</b><br />{active.addr}</div>
        </Overlay>
      )}
      {map && here && <Overlay map={map} lat={here.lat} lng={here.lng}><div className="here" title="내 위치" /></Overlay>}
    </>
  );
}
