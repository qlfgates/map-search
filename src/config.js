// 카카오 디벨로퍼스의 JavaScript 키 (공개용. REST API 키나 어드민 키는 넣지 않는다)
export const KAKAO_KEY = 'c35346467a4dee174e40ba85b46d3c5d';
// 처음 보이는 위치(서울)
export const START = {lat: 37.5665, lng: 126.978, level: 8};

// 검색한 직후의 지도 축소 단계. 7이면 축척 1km로, 첫 장소의 사방 1.5km 이상이 보인다. (3: 50m, 5: 250m, 6: 500m, 8: 2km)
export const RESULT_LEVEL = 7;

// Firebase 웹 앱 설정값(공개용). 채우면 허용한 계정으로 로그인해야 쓸 수 있고, null이면 로그인 없이 쓴다.
// 예: {apiKey: '…', authDomain: '….firebaseapp.com', projectId: '…', appId: '…'}
export const FIREBASE = null;
