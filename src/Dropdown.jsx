import {useEffect, useRef} from 'react';

// 지도 위의 목록 버튼. 고르거나 바깥을 누르거나 Esc를 누르면 접힌다.
// items: [{id, text, on, run}] on은 지금 고른 항목이다.
export default function Dropdown({id, label, hint, busy, items}) {
  const box = useRef(null);
  useEffect(() => {
    const close = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) box.current.open = false; };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close, true); document.removeEventListener('keydown', close); };
  }, []);
  return (
    <details id={id} className="menu float" ref={box}>
      <summary aria-label={hint}>{label}</summary>
      <ul>
        {items.map(i => <li key={i.id}><button type="button" id={i.id} aria-current={i.on || undefined} disabled={busy} onClick={() => { box.current.open = false; i.run(); }}>{i.text}</button></li>)}
      </ul>
    </details>
  );
}
