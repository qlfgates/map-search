import {REGIONS, findRegion, regionName} from './regions.js';

// 검색칸 아래의 지역 선택 상자. 따로 상태를 갖지 않고 '지역' 칸의 글(area)을 따라간다.
// 시·도만 고르면 지역 칸만 채우고(onArea), 시·군·구까지 정해지면 바로 찾는다(onPick).
export default function RegionPicker({area, onArea, onPick}) {
  const region = findRegion(area);
  const sido = region?.sido || REGIONS.find(r => regionName({sido: r.name, gu: ''}) === area.trim())?.name || '';
  const gus = REGIONS.find(r => r.name === sido)?.gu || [];
  const pick = (name, gu) => {
    if (!name) return onArea('');
    const next = {sido: name, gu};
    if (gu || !REGIONS.find(r => r.name === name).gu.length) onPick(next); else onArea(regionName(next));
  };
  return (
    <div id="brand" role="group" aria-labelledby="brandT">
      <b id="brandT">전국 매장, 지역별로 보기</b>
      <div>
        <select id="sido" aria-label="시·도" value={sido} onChange={e => pick(e.target.value, '')}>
          <option value="">시·도 선택</option>
          {REGIONS.map(r => <option key={r.name} value={r.name}>{r.label}</option>)}
        </select>
        <select id="gu" aria-label="시·군·구" disabled={!gus.length} value={region?.gu || ''} onChange={e => pick(sido, e.target.value)}>
          <option value="">{sido && !gus.length ? '전체' : '시·군·구 선택'}</option>
          {gus.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
    </div>
  );
}
