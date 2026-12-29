import {useEffect, useRef, useState} from 'react';
import {EXAMPLES, START} from './config.js';
import {franchiseOf, latLng, loadKakao, searchFranchise, searchPlaces} from './kakao.js';
import {idOf, loadSaved, storeSaved} from './places.js';
import Overlay from './Overlay.jsx';
import PlaceItem from './PlaceItem.jsx';
import FranchiseBar from './FranchiseBar.jsx';
import {ALL_REGIONS, regionName} from './regions.js';

const summary = (q, r) => `‘${q}’ 검색 결과 ${r.list.length}곳${r.more ? ' 이상' : ''}`;
const hashQuery = () => { try { return decodeURIComponent(location.hash.slice(1)); } catch { return ''; } };

export default function App() {
  const [map, setMap] = useState(null);
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');
  const [found, setFound] = useState({list: [], more: null});
  const [status, setStatus] = useState({text: '카카오맵을 불러오는 중…'});
  const [saved, setSaved] = useState(loadSaved);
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
      const q = hashQuery();
      if (q) search(q, false, m);
    }).catch(() => off || setStatus({text: '카카오맵을 불러오지 못했습니다. JavaScript 키, 등록한 도메인, 카카오맵 사용 설정을 확인해 주세요.', bad: true}));
    return () => { off = true; resize?.disconnect(); };
  }, []);

  async function search(text, inView = false, m = map) {
    const q = text.trim();
    if (!m) return;
    if (!q) { inputBox.current.focus(); return; }
    const mine = ++run.current, bounds = inView ? m.getBounds() : null;
    setInput(q); setQuery(q); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false); setRegion(null);
    if (!inView) setBrand('');
    setFound({list: [], more: null}); setStatus({text: `‘${q}’ 검색 중…`});
    let r;
    try { r = await searchPlaces(q, bounds); } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 다시 검색해 주세요.', bad: true});
    setFound(r);
    if (!inView) setBrand(franchiseOf(q, r.list));
    setStatus({text: r.list.length ? summary(q, r) : `‘${q}’에 맞는 장소가 없습니다. ${inView ? '지도를 넓히거나 ' : ''}이름을 줄이거나 도로명 주소로 검색해 보세요.`});
    history.replaceState(null, '', '#' + encodeURIComponent(q));
    if (r.list.length && !inView) { setActive(r.list[0]); goTo(r.list[0], 3, m); }
  }

  async function showRegion(next) {
    const mine = ++run.current, name = regionName(next);
    setRegion(next); setTab('results'); setActive(null); setMoved(false); setLoadingMore(false);
    setFound({list: [], more: null}); setStatus({text: `${name}의 ‘${brand}’ 매장을 찾는 중…`});
    let r;
    try { r = await searchFranchise(brand, name); } catch { r = null; }
    if (mine !== run.current) return;
    if (!r) return setStatus({text: '카카오 검색에 연결하지 못했습니다. 잠시 뒤 지역을 다시 골라 주세요.', bad: true});
    setFound({list: r.list, more: null});
    setStatus({text: !r.list.length ? `${name}에는 ‘${brand}’ 매장이 검색되지 않습니다.`
      : `${name} ‘${brand}’ 매장 ${r.list.length}곳${r.full ? ' (매장이 더 있을 수 있습니다. 지도를 확대해 ‘이 지역에서 다시 검색’을 눌러 보세요.)' : ''}`});
    fit(r.list);
  }

  async function loadMore() {
    const mine = run.current;
    setLoadingMore(true);
    try {
      const r = await found.more();
      if (mine !== run.current) return;
      const all = {list: [...found.list, ...r.list], more: r.more};
      setFound(all); setStatus({text: summary(query, all)});
    } catch {
      if (mine === run.current) setStatus({text: '결과를 더 불러오지 못했습니다. 다시 눌러 주세요.', bad: true});
    } finally {
      if (mine === run.current) setLoadingMore(false);
    }
  }

  function select(p) { setActive(p); goTo(p, 3); }

  function show(next) {
    setTab(next); setActive(null);
    fit(next === 'saved' ? saved : found.list);
  }

  function fit(ps) {
    if (!map || !ps.length) return;
    if (ps.length === 1) return goTo(ps[0], 3);
    const b = new window.kakao.maps.LatLngBounds();
    ps.forEach(p => b.extend(latLng(p)));
    quiet(); map.setBounds(b);
  }

  function toggle(p) {
    const id = idOf(p), next = saved.some(s => idOf(s) === id) ? saved.filter(s => idOf(s) !== id) : [...saved, p];
    setSaved(next); storeSaved(next);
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

  const inSaved = tab === 'saved', list = inSaved ? saved : found.list, savedIds = new Set(saved.map(idOf));
  const after = region && ALL_REGIONS[ALL_REGIONS.findIndex(r => r.sido === region.sido && r.gu === region.gu) + 1];
  const message = !inSaved ? status : {text: saved.length ? '이 브라우저에 저장된 장소입니다.' : '저장한 장소가 없습니다. 검색 결과에서 ‘저장’을 누르세요.'};

  return (
    <>
      <header>
        <h1>장소 지도 검색</h1>
        <form id="form" role="search" onSubmit={e => { e.preventDefault(); search(input); }}>
          <input id="q" ref={inputBox} type="search" value={input} onChange={e => setInput(e.target.value)} placeholder="장소 이름 또는 주소" aria-label="장소 이름 또는 주소" autoComplete="off" maxLength={200} />
          <button id="go">검색</button>
        </form>
        <div id="chips" role="group" aria-label="검색 예시">
          {EXAMPLES.map(x => <button key={x} type="button" onClick={() => search(x)}>{x}</button>)}
        </div>
      </header>
      <aside>
        <nav>
          <button id="tabR" type="button" aria-pressed={!inSaved} onClick={() => show('results')}>검색 결과</button>
          <button id="tabS" type="button" aria-pressed={inSaved} onClick={() => show('saved')}>저장한 장소{saved.length ? ` ${saved.length}` : ''}</button>
        </nav>
        <p id="msg" role="status" className={message.bad ? 'err' : ''}>{message.text}</p>
        {!inSaved && brand && <FranchiseBar brand={brand} region={region} onPick={showRegion} />}
        <ul id="list">
          {list.map((p, i) => (
            <PlaceItem key={idOf(p) + (inSaved ? '' : i)} p={p} no={i + 1} active={p === active} saved={savedIds.has(idOf(p))} inSaved={inSaved} here={here} onSelect={() => select(p)} onToggle={() => toggle(p)} />
          ))}
        </ul>
        {!inSaved && found.more && <button id="more" type="button" disabled={loadingMore} onClick={loadMore}>{loadingMore ? '불러오는 중…' : '결과 더 보기'}</button>}
        {!inSaved && after && <button id="next" type="button" onClick={() => showRegion(after)}>다음 지역: {regionName(after)}</button>}
      </aside>
      <main>
        <div id="map" ref={mapBox} role="region" aria-label="지도" />
        {moved && query && !inSaved && <button id="area" className="tool" type="button" onClick={() => search(input || query, true)}>이 지역에서 다시 검색</button>}
        <button id="me" className="tool" type="button" disabled={me.busy} onClick={locate}>{me.text}</button>
      </main>
      {map && list.map((p, i) => (
        <Overlay key={idOf(p) + i} map={map} lat={p.lat} lng={p.lng} x={0} y={1} z={p === active ? 1000 : 100 - i}>
          <button type="button" className={p === active ? 'pin on' : 'pin'} title={p.name} onClick={() => select(p)}>{i + 1}</button>
        </Overlay>
      ))}
      {map && active && list.includes(active) && (
        <Overlay key={'pop' + idOf(active)} map={map} lat={active.lat} lng={active.lng} y={1} z={2000}>
          <div className="pop"><b>{active.name}</b><br />{active.addr}</div>
        </Overlay>
      )}
      {map && here && <Overlay map={map} lat={here.lat} lng={here.lng}><div className="here" title="내 위치" /></Overlay>}
    </>
  );
}
