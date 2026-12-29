// Firebase는 이메일로만 가입할 수 있어 아이디를 이메일 꼴로 바꿔 보낸다.
// .invalid는 실제로 쓸 수 없는 주소라 다른 사람의 메일과 겹치지 않는다. firestore.rules와 같아야 한다.
const DOMAIN = '@map-search.invalid';

export const isId = t => /^[a-z][a-z0-9_]{3,19}$/i.test(t);
export const toEmail = name => name.includes('@') ? name : name.toLowerCase() + DOMAIN;
export const hasId = user => user.email.endsWith(DOMAIN);
// 화면과 허용 목록에 쓰는 이름: 아이디 또는 이메일(소문자)
export const nameOf = user => user.email.toLowerCase().replace(DOMAIN, '');
