import {REGIONS, dongsOf, findSido, parseRegion, regionName} from './regions.js';

// 검색칸 아래의 지역 선택 상자. 따로 상태를 갖지 않고 고른 지역 이름(area)을 따라간다.
// 시·도만 고르면 기억만 하고(onArea), 시·군·구나 동·읍·면을 고르면 바로 찾는다(onPick).
export default function RegionPicker({area, onArea, onPick}) {
  const region = parseRegion(area);
  const sido = region?.sido || findSido(area), gu = region?.gu || '', dong = region?.dong || '';
  const gus = REGIONS.find(r => r.name === sido)?.gu || [];
  const dongs = region ? dongsOf(region) : [];
  const pick = (name, g, d = '') => {
    if (!name) return onArea('');
    const next = {sido: name, gu: g, dong: d};
    if (g || !REGIONS.find(r => r.name === name).gu.length) onPick(next); else onArea(regionName(next));
  };
  const options = list => list.map(x => <option key={x} value={x}>{x}</option>);
  return (
    <div id="brand" role="group" aria-labelledby="brandT">
      <b id="brandT">전국 매장, 지역별로 보기</b>
      <div>
        <select id="sido" aria-label="시·도" value={sido} onChange={e => pick(e.target.value, '')}>
          <option value="">시·도</option>
          {REGIONS.map(r => <option key={r.name} value={r.name}>{r.label}</option>)}
        </select>
        <select id="gu" aria-label="시·군·구" disabled={!gus.length} value={gu} onChange={e => pick(sido, e.target.value)}>
          <option value="">{sido && !gus.length ? '전체' : '시·군·구'}</option>
          {options(gus)}
        </select>
        <select id="dong" aria-label="동·읍·면" disabled={!dongs.length} value={dong} onChange={e => pick(sido, gu, e.target.value)}>
          <option value="">{dongs.length ? '동 전체' : '동·읍·면'}</option>
          {options(dongs)}
        </select>
      </div>
    </div>
  );
}
