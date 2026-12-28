# 장소 지도 검색

장소 이름이나 주소로 검색해 카카오맵에 표시하는 React 웹페이지입니다.

**https://qlfgates.github.io/map-search/**

## 고치는 방법

소스는 `src/`에 있습니다. 루트의 `index.html`과 `assets/`는 빌드 결과이므로 직접 고치지 않습니다.

```bash
npm install
npm run build
```

빌드한 뒤 `src/`, `index.html`, `assets/`를 함께 `main`에 올리면 사이트에 반영됩니다. `src/`만 올리면 사이트는 바뀌지 않습니다.

| 파일 | 내용 |
|---|---|
| `src/config.js` | 카카오 키, 처음 위치, 예시 장소 |
| `src/App.jsx` | 화면 전체와 검색 흐름 |
| `src/PlaceItem.jsx` | 결과 목록의 한 줄 |
| `src/Overlay.jsx` | 지도 위의 핀과 말풍선 |
| `src/kakao.js` | 카카오맵 불러오기와 검색 |
| `src/places.js` | 장소 저장과 거리 계산 |
| `src/styles.css` | 디자인 |

`npm run dev`로 내 컴퓨터에서 볼 때는 표시되는 주소(보통 `http://localhost:5173`)를 아래 도메인 목록에 추가해야 지도가 나옵니다.

## 카카오 키

`KAKAO_KEY`는 카카오 디벨로퍼스의 JavaScript 키입니다. 웹페이지에 공개되는 키이며, **앱 → 플랫폼 키 → JavaScript 키**의 JavaScript SDK 도메인에 등록한 주소에서만 작동합니다. REST API 키와 어드민 키는 저장소에 올리지 않습니다.
