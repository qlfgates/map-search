# 장소 지도 검색

장소 이름이나 주소로 검색해 카카오맵에 표시하는 React 웹페이지입니다. `교촌치킨, 자담치킨`처럼 쉼표로 나누면 한꺼번에(5개까지) 찾습니다. 주차장, 출입구, 화장실, 매표소처럼 딸린 시설은 그 이름으로 직접 찾을 때만 나옵니다.

**https://qlfgates.github.io/map-search/**

## 고치는 방법

`src/`의 파일을 고쳐 `main`에 올리면 GitHub Actions가 빌드해 1~2분 뒤 사이트에 반영합니다. GitHub 웹에서 바로 고쳐도 됩니다. 빌드가 실패하면 이전 사이트가 그대로 유지되며, 진행 상황은 **Actions** 탭에서 볼 수 있습니다.

| 파일 | 내용 |
|---|---|
| `src/config.js` | 카카오 키, 처음 위치, 검색 직후 지도 축소 단계 |
| `src/App.jsx` | 화면 전체와 검색 흐름 |
| `src/PlaceItem.jsx` | 결과 목록의 한 줄 |
| `src/Overlay.jsx` | 지도 위의 핀과 말풍선 |
| `src/kakao.js` | 카카오맵 불러오기와 검색, 프랜차이즈 판별 |
| `src/RegionPicker.jsx` | 검색칸 아래의 시·도, 시·군·구, 동·읍·면 선택 상자 |
| `src/dongs.js` | 시·군·구별 법정동·읍·면 이름(출처: 행정안전부) |
| `src/regions.js` | 전국 시·도와 시·군·구 이름, 공유 주소의 지역 이름 해석 |
| `src/position.js` | 검색에 쓸 현재 위치 |
| `src/history.js` | 검색 기록 DB |
| `src/HistoryList.jsx` | '최근 검색' 목록 |
| `src/saved.js` | 저장한 장소 목록 |
| `src/SavedMissing.jsx` | 다시 찾지 못한 저장 장소 |
| `src/Root.jsx`, `src/Gate.jsx`, `src/Login.jsx`, `src/account.js` | 로그인 페이지와 허용된 계정 확인 |
| `src/firebase.js`, `src/cloud.js` | Firebase 연결, 계정에 저장한 장소와 기록 |
| `firestore.rules` | 계정 데이터 접근 규칙(Firebase 콘솔에 붙여 넣는다) |
| `src/Maps.jsx`, `src/MapSwitch.jsx` | 카카오맵·구글맵 전환 |
| `src/GoogleApp.jsx`, `src/GoogleOverlay.jsx`, `src/google.js` | 구글맵 화면과 검색 |
| `src/terms.js` | 쉼표 검색어 나누기, 주소창의 검색어 |
| `src/Dropdown.jsx`, `src/OutputMenu.jsx`, `src/PrintList.jsx`, `src/excel.js` | 검색 결과 인쇄, 엑셀(카카오맵 링크만. 정책상 이름과 주소는 넣을 수 없음) |
| `src/stores.js`, `scripts/update-stores.mjs`, `.github/workflows/stores.yml` | 이름·주소 엑셀. 정부 상가 정보(소상공인시장진흥공단, 이용허락범위 제한 없음)를 분기마다 받아 쓴다. 저장소 Secrets에 `DATA_GO_KR_KEY`가 필요하다 |
| `src/tablets.js` | 'T존재' 표시 |
| `src/torder.js` | 티오더가 공개한 설치 매장의 대조용 값(`node scripts/update-torder.mjs`로 갱신) |
| `src/distance.js` | 거리 계산과 거리순 정렬 |
| `src/styles.css` | 디자인 |

내 컴퓨터에서 미리 보려면 Node.js를 설치하고 `npm install`, `npm run dev`를 차례로 실행합니다. 이때는 표시되는 주소(보통 `http://localhost:5173`)를 아래 도메인 목록에 추가해야 지도가 나옵니다.

## 공개 설정

저장소의 **Settings → Pages → Source**가 `GitHub Actions`여야 합니다. 빌드 절차는 `.github/workflows/deploy.yml`에 있습니다.

## 로그인

`src/config.js`의 `LOGIN`이 `'on'`이면 허용한 계정으로 로그인해야 쓸 수 있고, `'preview'`면 주소 끝에 `?login`을 붙였을 때만 로그인 화면이 나오며, `'off'`면 로그인을 쓰지 않습니다. 저장한 장소와 검색 기록은 로그인하면 계정(Firestore의 `users/{uid}`)에 남습니다. 켜기 전에 Firebase 콘솔에서 `firestore.rules`를 게시해야 합니다.

- 사용자 허용: Firestore의 `allowed` 컬렉션에 아이디 또는 구글 계정 이메일(소문자)을 문서 ID로 추가합니다. 아이디는 누구나 먼저 가입할 수 있으므로, 본인이 가입한 것을 확인한 뒤에 추가합니다. 지우면 허용이 취소됩니다.
- 사이트 코드는 공개되어 있어 로그인 화면은 검색 화면을 가리는 역할만 합니다. 계정 데이터는 규칙이 지킵니다.

## 구글맵

`src/config.js`의 `GOOGLE_KEY`에 키를 넣어야 작동합니다. 키는 공개되므로 웹사이트(`https://qlfgates.github.io/*`)와 API(Maps JavaScript API, Places API (New))를 제한한 것만 넣습니다.

- 구글 장소 정보는 약관상 카카오맵과 함께 보여 주거나 저장할 수 없어 화면을 나눴습니다.
- `src/google.js`의 `FIELDS`에 전화번호, 평점, 영업시간을 넣으면 요금 등급이 올라가고 무료 사용량이 줄어듭니다.

## 카카오 정책

최근 검색은 브라우저의 IndexedDB(`map-search` DB)에 검색어, 지역, 검색한 시간, 눌러 본 장소 ID만 최대 500개 남깁니다. 결과 값은 넣지 않습니다.

카카오 검색 결과(이름, 주소, 좌표 등)는 기기나 서버에 저장하지 않습니다. 저장한 장소는 장소 ID, 사용자가 입력한 검색어, 저장할 때 사용자의 위치(약 10m 단위)만 남기고, 목록을 열 때 다시 검색합니다.

## 카카오 키

`KAKAO_KEY`는 카카오 디벨로퍼스의 JavaScript 키입니다. 웹페이지에 공개되는 키이며, **앱 → 플랫폼 키 → JavaScript 키**의 JavaScript SDK 도메인에 등록한 주소에서만 작동합니다. REST API 키와 어드민 키는 저장소에 올리지 않습니다.

`T존재`는 티오더 공개 자료로만 정합니다. 네이버·카카오의 사진과 후기는 자동으로 수집하지 않습니다.
