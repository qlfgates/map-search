import {useEffect, useRef, useState} from 'react';
import {distance} from './distance.js';

function Links({p}) {
  const [copy, setCopy] = useState('주소 복사');
  const n = encodeURIComponent(p.name.replace(/[,/]/g, ' ')), pos = p.lat + ',' + p.lng;
  const link = (href, text) => <a href={href} target="_blank" rel="noopener">{text}</a>;
  const onCopy = async () => {
    try { await navigator.clipboard.writeText(p.addr || p.name); setCopy('복사됨'); } catch { setCopy('복사 실패'); }
  };
  return (
    <div className="links">
      {p.web && link(p.web, '상세 정보')}
      {p.kr && link(`https://map.kakao.com/link/to/${n},${pos}`, '카카오맵 길찾기')}
      {p.kr && link(`https://map.naver.com/p/search/${n}`, '네이버 지도')}
      {link(`https://www.google.com/maps/search/?api=1&query=${pos}`, '구글 지도')}
      <button type="button" onClick={onCopy}>{copy}</button>
    </div>
  );
}

export default function PlaceItem({p, no, active, saved, inSaved, here, onSelect, onToggle}) {
  const li = useRef(null);
  useEffect(() => { if (active) li.current.scrollIntoView({block: 'nearest'}); }, [active]);
  const lines = [p.kind, p.addr, p.tel, here && '내 위치에서 ' + distance(p, here)].filter(Boolean);
  return (
    <li ref={li} className={active ? 'on' : ''}>
      <button type="button" className="item" onClick={onSelect}>
        <span className="no">{no}</span>
        <span><b>{p.name}</b>{lines.map((t, i) => <small key={i}>{t}</small>)}</span>
      </button>
      <button type="button" className="save" aria-label={`${p.name} ${saved ? '저장 취소' : '저장'}`} onClick={onToggle}>
        {saved ? (inSaved ? '삭제' : '저장됨') : '저장'}
      </button>
      {active && <Links p={p} />}
    </li>
  );
}
