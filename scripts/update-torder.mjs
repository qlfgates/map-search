// 티오더가 공개한 설치 매장 지도(고양·수원·경주·거제)를 읽어 src/torder.js를 만든다.
// 실행: node scripts/update-torder.mjs
// 저장소가 공개라서 매장 이름과 주소는 옮기지 않고, 대조에만 쓰는 짧은 값으로 바꿔 넣는다.
import {writeFileSync} from 'node:fs';
import {addressKey, digest, plain} from '../src/tablet-match.js';

const URL = 'https://www.torder.com/interview/post/rescene-torder-map';
const html = await (await fetch(URL)).text();
const stores = [...html.matchAll(/\{"city":"[^{}]*\}/g)].map(m => JSON.parse(m[0])).filter(s => s.name && s.address);
const keys = new Set(stores.filter(s => addressKey(s.address)).map(s => digest(addressKey(s.address) + '|' + plain(s.name).slice(0, 2))));
if (keys.size < 100) throw Error(`매장을 ${keys.size}곳만 읽었습니다. 페이지 구조가 바뀌었는지 확인하세요.`);
writeFileSync(new globalThis.URL('../src/torder.js', import.meta.url), `// scripts/update-torder.mjs가 만든 파일. 직접 고치지 않는다.
// 출처: ${URL} (${new Date().toISOString().slice(0, 10)} 확인)
export default '${[...keys].sort().join(' ')}';
`);
console.log(`${stores.length}곳 중 ${keys.size}곳`);
