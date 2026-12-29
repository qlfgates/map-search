import {distance} from './distance.js';

// 인쇄할 때만 보이는 검색 결과 표. 화면의 나머지는 styles.css의 @media print가 숨긴다.
// 카카오 정책상 검색 결과를 파일로 저장할 수는 없고, 브라우저 인쇄는 개인 목적이면 쓸 수 있다.
export default function PrintList({title, list, here}) {
  return (
    <section id="print">
      <h2>{title}</h2>
      <table>
        <thead><tr><th>번호</th><th>이름</th><th>주소</th><th>전화번호</th>{here && <th>거리</th>}</tr></thead>
        <tbody>{list.map((p, i) => <tr key={p.id + i}><td>{i + 1}</td><td>{p.name}</td><td>{p.addr}</td><td>{p.tel}</td>{here && <td>{distance(p, here)}</td>}</tr>)}</tbody>
      </table>
      <p>{new Date().toLocaleDateString('ko-KR')} 검색 · 출처: 카카오맵 오픈 API</p>
    </section>
  );
}
