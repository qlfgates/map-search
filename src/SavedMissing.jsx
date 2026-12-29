import {useState} from 'react';
import {placeUrl} from './saved.js';

// 저장했지만 다시 찾지 못한 장소. 사용자가 이름을 적으면 그 검색어로 다시 찾는다.
export default function SavedMissing({s, no, loading, bad, onRename, onRemove}) {
  const [q, setQ] = useState(s.q);
  const url = placeUrl(s.id);
  return (
    <li>
      <div className="item">
        <span className="no">{no}</span>
        <span>
          <b>{s.q ? `‘${s.q}’ 검색에서 저장한 장소` : '전에 저장한 장소'}</b>
          <small>{loading ? (bad ? '불러오지 못했습니다.' : '불러오는 중…') : '자동으로 찾지 못했습니다. 이름이나 주소를 자세히 적어 주세요.'}</small>
        </span>
      </div>
      <button type="button" className="save" aria-label="저장한 장소 삭제" onClick={onRemove}>삭제</button>
      {!loading && (
        <form className="links" onSubmit={e => { e.preventDefault(); if (q.trim()) onRename(q.trim()); }}>
          {url && <a href={url} target="_blank" rel="noopener">카카오맵에서 보기</a>}
          <input value={q} onChange={e => setQ(e.target.value)} aria-label="장소 이름 또는 주소" placeholder="예: 정자동 스타벅스" maxLength={200} />
          <button>다시 찾기</button>
        </form>
      )}
    </li>
  );
}
