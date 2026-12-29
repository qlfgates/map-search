import {useEffect, useRef, useState} from 'react';
import {distance} from './distance.js';

// 상세 정보, 길찾기, 다른 지도, 주소 복사를 모은 펼침 목록
function Links({p, onOpen}) {
  const [copy, setCopy] = useState('주소 복사');
  const n = encodeURIComponent(p.name.replace(/[,/]/g, ' ')), pos = p.lat + ',' + p.lng;
  const link = (href, text) => <li><a href={href} target="_blank" rel="noopener">{text}</a></li>;
  const onCopy = async () => {
    try { await navigator.clipboard.writeText(p.addr || p.name); setCopy('복사됨'); } catch { setCopy('복사 실패'); }
  };
  return (
    <details className="menu" onToggle={e => { if (e.currentTarget.open) { e.currentTarget.scrollIntoView({block: 'nearest'}); onOpen(); } }}>
      <summary>상세 정보 · 길찾기</summary>
      <ul>
      {p.web && link(p.web, '상세 정보')}
      {p.tel && <li><a href={'tel:' + p.tel.replace(/[^\d+]/g, '')}>전화로 확인</a></li>}
      {p.web && link('https://search.naver.com/search.naver?query=' + encodeURIComponent(`${p.name} 키오스크 테이블오더`), '사진·후기로 확인 (네이버 검색)')}
      {p.kr && link(`https://map.kakao.com/link/to/${n},${pos}`, '카카오맵 길찾기')}
      {p.kr && link(`https://map.naver.com/p/search/${n}`, '네이버 지도')}
      {link(`https://www.google.com/maps/search/?api=1&query=${pos}`, '구글 지도')}
      <li><button type="button" onClick={onCopy}>{copy}</button></li>
      </ul>
    </details>
  );
}

export default function PlaceItem({p, tablet, no, active, saved, inSaved, seen, here, onSelect, onToggle, onOpen}) {
  const li = useRef(null);
  useEffect(() => { if (active) li.current.scrollIntoView({block: 'nearest'}); }, [active]);
  const lines = [p.addr, p.tel, here && '내 위치에서 ' + distance(p, here)].filter(Boolean);
  return (
    <li ref={li} className={(active ? 'on' : '') + (tablet ? ' has' : '')}>
      <button type="button" className="item" onClick={onSelect}>
        <span className="no">{no}</span>
        <span><b>{p.name}{seen && <em>본 곳</em>}</b>{lines.map((t, i) => <small key={i}>{t}</small>)}</span>
      </button>
      <div className="side">
      {tablet && <span className="t" title="티오더 공개 자료">T존재</span>}
      <button type="button" className="save" aria-label={`${p.name} ${saved ? '저장 취소' : '저장'}`} onClick={onToggle}>
        {saved ? (inSaved ? '삭제' : '저장됨') : '저장'}
      </button>
      </div>
      {active && tablet && <p className="note">티오더 <a href={tablet} target="_blank" rel="noopener">공개 자료</a>에 테이블오더 매장으로 나와 있습니다.</p>}
      {active && <Links p={p} onOpen={onOpen} />}
    </li>
  );
}
