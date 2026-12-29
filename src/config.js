// 카카오 디벨로퍼스의 JavaScript 키 (공개용. REST API 키나 어드민 키는 넣지 않는다)
export const KAKAO_KEY = 'c35346467a4dee174e40ba85b46d3c5d';
// 구글 지도 API 키 (공개용. 구글 클라우드에서 이 사이트 주소와 필요한 API만 쓰도록 제한한 키만 넣는다)
export const GOOGLE_KEY = 'AIzaSyC5PxIMv0P99E0UOq1V8f7JsN6lzaE6gLE';
// 처음 보이는 위치(서울)
export const START = {lat: 37.5665, lng: 126.978, level: 8};

// 검색한 직후의 지도 축소 단계. 7이면 축척 1km로, 첫 장소의 사방 1.5km 이상이 보인다. (3: 50m, 5: 250m, 6: 500m, 8: 2km)
export const RESULT_LEVEL = 7;

// Firebase 웹 앱 설정값(공개용. 서비스 계정 키는 넣지 않는다)
export const FIREBASE = {
  apiKey: 'AIzaSyBBc5gYKS4QV5ymJgQHpZ2XmCPHQN9a_T4',
  authDomain: 'map-search-33ef1.firebaseapp.com',
  projectId: 'map-search-33ef1',
  appId: '1:1031399447049:web:3c995810b04a5232b176d8',
};
// 로그인: 'on'이면 허용한 계정으로 로그인해야 쓸 수 있다. 'preview'면 주소 끝에 ?login을 붙였을 때만, 'off'면 쓰지 않는다.
const LOGIN = 'on';
const asked = new URLSearchParams(location.search).has('login');
export const PREVIEW = LOGIN === 'preview';
export const USE_LOGIN = LOGIN === 'on' || (PREVIEW && asked) || import.meta.env.MODE === 'emulator';
