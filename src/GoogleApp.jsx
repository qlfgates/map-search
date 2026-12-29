import {useEffect, useRef, useState} from 'react';
import {GOOGLE_KEY, START} from './config.js';
import {byDistance, distance} from './distance.js';
import {loadGoogle, searchGoogle} from './google.js';
import {currentPosition} from './position.js';
import {pickable, regionName} from './regions.js';
import {MAX_TERMS, readHash, splitTerms, writeHash} from './terms.js';
import GoogleOverlay from './GoogleOverlay.jsx';
import MapSwitch from './MapSwitch.jsx';
import RegionPicker from './RegionPicker.jsx';

const RESULT_ZOOM = 14, PLACE_ZOOM = 17;
const squash = t => t.replace(/\s/g, '').toLowerCase();

function Item({p, no, active, here, onSelect}) {
  const li = useRef(null), [copy, setCopy] = useState('주소 복사');
  useEffect(() => { if (active) li.current.scrollIntoView({block: 'nearest'}); }, [active]);
  const onCopy = async () => { try { await navigator.clipboard.writeText(p.addr || p.name); setCopy('복사됨'); } catch { setCopy('복사 실패'); } };
  const route = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(p.name)}&destination_place_id=${p.id}`;
  return (
    <li ref={li} className={active ? 'on' : ''}>
      <button type="button" className="item wide" onClick={onSelect}>
        <span className="no">{no}</span>
        <span><b>{p.name}</b><small>{p.addr}</small>{here && <small>내 위치에서 {distance(p, here)}</small>}</span>
      </button>
      {active && <details className="menu" onToggle={e => e.currentTarget.open && e.currentTarget.scrollIntoView({block: 'nearest'})}>
        <summary>상세 정보 · 길찾기</summary>
        <ul>
          {p.web && <li><a href={p.web} target="_blank" rel="noopener">구글 지도에서 보기</a></li>}
          <li><a href={route} target="_blank" rel="noopener">구글 지도 길찾기</a></li>
          <li><button type="button" onClick={onCopy}>{copy}</button></li>
        </ul>
      </details>}
    </li>
  );
}

// 구글 지도로 찾는 화면. 구글 약관에 따라 검색 결과를 저장하지 않고, 구글 지도와 함께만 보여 준다.
export default function GoogleApp({account, onSwitch}) {
  const [map, setMap] = useState(null);
  const [input, setInput] = useState(() => readHash()[0] || '');
  const [area, setArea] = useState(() => pickable(readHash()[1] || ''));
  const [status, setStatus] = useState({text: '구글 지도를 불러오는 중…'});
  const [list, setList] = useState([]);
  const [active, setActive] = useState(null);
  const [here, setHere] = useState(null);
  const [me, setMe] = useState({text: '내 위치'});
  const [moved, setMoved] = useState(false);
  const mapBox = useRef(null), inputBox = useRef(null), run = useRef(0), quietUntil = useRef(0);

  const quiet = () => { quietUntil.current = Date.now() + 1000; };
  const goTo = (p, zoom, m = map) => { quiet(); m.setZoom(zoom); m.setCenter({lat: p.lat, lng: p.lng}); };

  useEffect(() => {
    if (!GOOGLE_KEY) return setStatus({text: '구글맵을 준비하고 있습니다. 구글 지도 API 키를 넣으면 사용할 수 있습니다.'});
    let off = false;
    const denied = () => { run.current++; setList([]); setStatus({text: '구글 지도 키를 사용할 수 없습니다. 키, 허용한 웹사이트 주소, 결제 설정을 확인해 주세요.', bad: true}); };
    window.gm_authFailure = denied;    // 키가 거부되면 구글이 부르는 함수
    loadGoogle().then(() => {
      if (off) return;
      const m = new google.maps.Map(mapBox.current, {center: {lat: START.lat, lng: START.lng}, zoom: 12, disableDefaultUI: true, zoomControl: true, zoomControlOptions: {position: google.maps.ControlPosition.RIGHT_TOP}, gestureHandling: 'greedy', clickableIcons: false});
      const onMove = () => { if (Date.now() > quietUntil.current) setMoved(true); };
      m.addListener('dragend', onMove); m.addListener('zoom_changed', onMove);
      quiet(); setMap(m);
      setStatus({text: '장소 이름이나 주소를 입력하면 구글 지도에서 찾습니다.'});
      const [q, where] = readHash();
      if (q) search(q, {where, m, ask: false});
    }).catch(() => off || setStatus({text: '구글 지도를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.', bad: true}));
    return () => { off = true; run.current++; window.gm_authFailure = undefined; };
  }, []);

  // 검색어마다 구글을 한 번씩 부른다. 부를 때마다 사용량에 들어가므로 검색을 눌렀을 때만 찾는다.
  async function search(text, {where = '', inView = false, m = map, ask = true} = {}) {
    if (!m) return;
    const all = splitTerms(text), terms = all.slice(0, MAX_TERMS);
    let q = terms.join(', '), place = inView ? '' : where.trim();
    if (!q && !place) return inputBox.current.focus();
    if (!inView) setArea(pickable(place));
    if (!q) { q = place; terms.push(place); place = ''; }
    const mine = ++run.current, bounds = inView ? m.getBounds() : null;
    setInput(q); setActive(null); setMoved(false); setList([]);
    setStatus({text: `‘${place ? place + ' ' : ''}${q}’ 검색 중…`});
    const at = here || await currentPosition(ask && !place && !inView);
    if (mine !== run.current) return;
    if (at) setHere(at);
    const found = [], parts = [];
    let failed;
    for (const term of terms) {
      try {
        const r = await searchGoogle(place ? place + ' ' + term : term, {bounds, at: place ? null : at});
        found.push(...r.filter(p => !found.some(x => x.id === p.id)));
        parts.push(`‘${term}’ ${r.length ? r.length + '곳' : '없음'}`);
      } catch (e) { console.warn(e); failed = e; parts.push(`‘${term}’ 연결 실패`); }
      if (mine !== run.current) return;
    }
    if (failed && !found.length) return setStatus({text: /EXHAUSTED|quota/i.test(failed.code + failed.message) ? '구글 검색 사용량 한도를 넘었습니다. 카카오맵으로 바꿔 검색해 주세요.' : '구글 검색에 연결하지 못했습니다. 잠시 뒤 다시 검색해 주세요.', bad: true});
    if (!inView) writeHash(q, place);
    const sorted = byDistance(found, at);
    setList(sorted);
    setStatus({text: (place ? place + ' ' : '') + parts.join(', ') + (found.length && at ? ' · 가까운 순' : '') + (all.length > MAX_TERMS ? ` · 한 번에 ${MAX_TERMS}개까지 검색합니다.` : '')});
    if (!found.length || inView) return;
    if (place && found.length > 1) return fit(sorted, m);
    // 이름이 검색어와 같은 곳이 있으면 목록 순서와 상관없이 그곳을 먼저 보여 준다.
    const main = sorted.find(p => squash(p.name) === squash(q)) || sorted[0];
    setActive(main); goTo(main, RESULT_ZOOM, m);
  }

  function fit(ps, m) {
    const b = new google.maps.LatLngBounds();
    ps.forEach(p => b.extend({lat: p.lat, lng: p.lng}));
    quiet(); m.fitBounds(b, 40);
  }
  function pickRegion(next) {
    setArea(regionName(next));
    if (input.trim()) search(input, {where: regionName(next)}); else inputBox.current.focus();
  }
  async function locate() {
    if (!map) return;
    setMe({text: '위치 찾는 중…', busy: true});
    const at = await currentPosition();
    setMe({text: at ? '내 위치' : '위치를 찾지 못했습니다'});
    if (at) { setHere(at); goTo(at, 15); } else setTimeout(() => setMe({text: '내 위치'}), 3500);
  }
  const select = p => { setActive(p); goTo(p, PLACE_ZOOM); };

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
        <p id="msg" role="status" className={status.bad ? 'err' : ''}>{status.text}</p>
        {list.length > 0 && <p id="by" translate="no">Google Maps</p>}
        <ul id="list">{list.map((p, i) => <Item key={p.id} p={p} no={i + 1} active={p === active} here={here} onSelect={() => select(p)} />)}</ul>
        <p id="terms">구글맵 검색에는 <a href="https://maps.google.com/help/terms_maps/" target="_blank" rel="noopener">Google 지도 이용약관</a>과 <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">개인정보처리방침</a>이 적용됩니다.</p>
        {account && !list.length && <p id="account">{account.name} <button type="button" onClick={account.logout}>로그아웃</button></p>}
      </aside>
      <main>
        <div id="map" ref={mapBox} role="region" aria-label="구글 지도" />
        {moved && list.length > 0 && <button id="area" className="tool" type="button" onClick={() => search(input, {inView: true})}>이 지역에서 다시 검색</button>}
        <MapSwitch now="google" onSwitch={() => { writeHash(input.trim(), area); onSwitch(); }} />
        {map && <button id="me" className="tool" type="button" disabled={me.busy} onClick={locate}>{me.text}</button>}
      </main>
      {map && list.map((p, i) => (
        <GoogleOverlay key={p.id} map={map} lat={p.lat} lng={p.lng} x={0} y={1} z={p === active ? 1000 : 100 - i}>
          <button type="button" className={p === active ? 'pin on' : 'pin'} title={p.name} onClick={() => select(p)}>{i + 1}</button>
        </GoogleOverlay>
      ))}
      {map && active && <GoogleOverlay key={'pop' + active.id} map={map} lat={active.lat} lng={active.lng} y={1} z={2000}><div className="pop"><b>{active.name}</b><br />{active.addr}</div></GoogleOverlay>}
      {map && here && <GoogleOverlay map={map} lat={here.lat} lng={here.lng}><div className="here" title="내 위치" /></GoogleOverlay>}
    </>
  );
}
