// 매장 이름과 도로명 주소를 비교하기 쉬운 꼴로 바꾼다.
export const plain = t => (t || '').toLowerCase().replace(/[^0-9a-z가-힣]/g, '');

// '경기 수원시 권선구 오목천로 125, 1층' → '수원시권선구오목천로125'. 도로명 주소가 아니면 ''
export function addressKey(a) {
  const m = /^\S+\s+(.*?(?:로|길)\s*\d+(?:-\d+)?)(?=[\s,.(]|번지|$)/.exec(a || '');
  return m ? m[1].replace(/\s/g, '') : '';
}

// 문자열을 짧은 값으로 바꾼다(cyrb53).
export function digest(t) {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < t.length; i++) {
    const c = t.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
