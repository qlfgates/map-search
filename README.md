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
| `src/tablets.js` | 'T존재' 표시와 키오스크·테이블오더 기록 |
| `src/torder.js` | 티오더가 공개한 설치 매장의 대조용 값(`node scripts/update-torder.mjs`로 갱신) |
| `src/distance.js` | 거리 계산과 거리순 정렬 |
| `src/styles.css` | 디자인 |

내 컴퓨터에서 미리 보려면 Node.js를 설치하고 `npm install`, `npm run dev`를 차례로 실행합니다. 이때는 표시되는 주소(보통 `http://localhost:5173`)를 아래 도메인 목록에 추가해야 지도가 나옵니다.

## 공개 설정

저장소의 **Settings → Pages → Source**가 `GitHub Actions`여야 합니다. 빌드 절차는 `.github/workflows/deploy.yml`에 있습니다.

## 카카오 정책

최근 검색은 브라우저의 IndexedDB(`map-search` DB)에 검색어, 지역, 검색한 시간, 눌러 본 장소 ID만 최대 500개 남깁니다. 결과 값은 넣지 않습니다.

카카오 검색 결과(이름, 주소, 좌표 등)는 기기나 서버에 저장하지 않습니다. 저장한 장소는 장소 ID, 사용자가 입력한 검색어, 저장할 때 사용자의 위치(약 10m 단위)만 남기고, 목록을 열 때 다시 검색합니다.

## 카카오 키

`KAKAO_KEY`는 카카오 디벨로퍼스의 JavaScript 키입니다. 웹페이지에 공개되는 키이며, **앱 → 플랫폼 키 → JavaScript 키**의 JavaScript SDK 도메인에 등록한 주소에서만 작동합니다. REST API 키와 어드민 키는 저장소에 올리지 않습니다.

키오스크·테이블오더 기록은 장소 ID와 사용자가 고른 값만 브라우저에 남깁니다. `T존재`는 이 기록과 티오더 공개 자료로만 정하며, 기록이 우선합니다. 네이버·카카오의 사진과 후기는 자동으로 수집하지 않습니다.
