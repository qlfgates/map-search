import {useEffect, useRef, useState} from 'react';
import {distance} from './distance.js';
import {TYPES} from './tablets.js';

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

// 키오스크·테이블오더가 있는지 직접 확인한 내용을 적는다.
function Note({p, note, tablet, onNote}) {
  return (
    <div className="note" role="group" aria-label={`${p.name} 키오스크·테이블오더 기록`}>
      {TYPES.map(([type, name]) => <button key={type} type="button" aria-pressed={(note || '').split('+').includes(type)} onClick={() => onNote(type)}>{name}</button>)}
      <small>{tablet.mine ? '직접 기록한 내용입니다. 다시 누르면 지워집니다.'
        : tablet.url ? <>티오더 <a href={tablet.url} target="_blank" rel="noopener">공개 자료</a>에 있는 매장입니다.</>
        : '확인한 내용을 눌러 기록하세요.'}</small>
    </div>
  );
}

export default function PlaceItem({p, note, tablet, onNote, no, active, saved, inSaved, seen, here, onSelect, onToggle, onOpen}) {
  const li = useRef(null);
  useEffect(() => { if (active) li.current.scrollIntoView({block: 'nearest'}); }, [active]);
  const lines = [p.addr, p.tel, here && '내 위치에서 ' + distance(p, here)].filter(Boolean);
  return (
    <li ref={li} className={(active ? 'on' : '') + (tablet.has ? ' has' : '')}>
      <button type="button" className="item" onClick={onSelect}>
        <span className="no">{no}</span>
        <span><b>{p.name}{seen && <em>본 곳</em>}</b>{lines.map((t, i) => <small key={i}>{t}</small>)}</span>
      </button>
      <div className="side">
      {tablet.has && <span className="t" title={tablet.mine ? '직접 기록' : '티오더 공개 자료'}>T존재</span>}
      <button type="button" className="save" aria-label={`${p.name} ${saved ? '저장 취소' : '저장'}`} onClick={onToggle}>
        {saved ? (inSaved ? '삭제' : '저장됨') : '저장'}
      </button>
      </div>
      {active && /^\d+$/.test(p.id) && <Note p={p} note={note} tablet={tablet} onNote={onNote} />}
      {active && <Links p={p} onOpen={onOpen} />}
    </li>
  );
}
