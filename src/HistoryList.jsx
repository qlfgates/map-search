const when = time => {
  const d = new Date(time), today = new Date().toDateString() === d.toDateString();
  return d.toLocaleString('ko-KR', today ? {hour: 'numeric', minute: '2-digit'} : {year: 'numeric', month: 'long', day: 'numeric'});
};

// '최근 검색' 탭의 목록. 누르면 같은 검색어와 지역으로 다시 검색한다.
export default function HistoryList({list, onPick, onRemove}) {
  return list.map(h => (
    <li key={h.key}>
      <button type="button" className="item past" onClick={() => onPick(h)}>
        <span><b>{h.q}</b><small>{h.region || '지역 선택 안 함'}</small><small>{when(h.time)}{h.places.length ? ` · 눌러 본 장소 ${h.places.length}곳` : ''}</small></span>
      </button>
      <button type="button" className="save" aria-label={`${h.region} ${h.q} 검색 기록 삭제`.trim()} onClick={() => onRemove(h.key)}>삭제</button>
    </li>
  ));
}
