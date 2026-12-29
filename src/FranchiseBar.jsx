import {useEffect, useState} from 'react';
import {REGIONS} from './regions.js';

// 프랜차이즈의 전국 매장을 지역별로 고르는 막대. 지역을 고를 때만 카카오에 검색한다.
export default function FranchiseBar({brand, region, onPick}) {
  const [sido, setSido] = useState('');
  useEffect(() => { setSido(region?.sido || ''); }, [region]);
  const gus = REGIONS.find(r => r.name === sido)?.gu || [];
  const pickSido = name => {
    setSido(name);
    if (name && !REGIONS.find(r => r.name === name).gu.length) onPick({sido: name, gu: ''});
  };
  return (
    <div id="brand">
      <b>{brand} 전국 매장, 지역별로 보기</b>
      <div>
        <select id="sido" aria-label="시·도" value={sido} onChange={e => pickSido(e.target.value)}>
          <option value="">시·도 선택</option>
          {REGIONS.map(r => <option key={r.name} value={r.name}>{r.label}</option>)}
        </select>
        <select id="gu" aria-label="시·군·구" disabled={!gus.length} value={region?.sido === sido ? region.gu : ''} onChange={e => e.target.value && onPick({sido, gu: e.target.value})}>
          <option value="">{sido && !gus.length ? '전체' : '시·군·구 선택'}</option>
          {gus.map(g => <option key={g} value={g}>{g}</option>)}
        </select>
      </div>
    </div>
  );
}
