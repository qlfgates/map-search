import {useEffect, useRef} from 'react';

// 지도 왼쪽 위의 출력 목록: 인쇄, 엑셀. 고르거나 바깥을 누르거나 Esc를 누르면 접힌다.
export default function OutputMenu({busy, onPrint, onExcel}) {
  const box = useRef(null);
  useEffect(() => {
    const close = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !box.current.contains(e.target)) box.current.open = false; };
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', close);
    return () => { document.removeEventListener('pointerdown', close, true); document.removeEventListener('keydown', close); };
  }, []);
  const item = (id, text, run) => <li><button type="button" id={id} disabled={busy} onClick={() => { box.current.open = false; run(); }}>{text}</button></li>;
  return (
    <details id="out" className="menu" ref={box}>
      <summary>{busy ? '준비 중' : '출력'}</summary>
      <ul>
        {item('toPrint', '인쇄', onPrint)}
        {item('toExcel', '엑셀(링크)', onExcel)}
      </ul>
    </details>
  );
}
