# 장소 지도 검색

장소 이름이나 주소로 검색해 지도에 표시하는 웹페이지입니다. `index.html` 하나로 작동하며 API 키가 필요 없습니다.

## GitHub Pages로 열기

1. 저장소의 **Settings → Pages**로 이동합니다.
2. **Source**는 `Deploy from a branch`, **Branch**는 `main` / `/ (root)`를 고르고 **Save**를 누릅니다.
3. 잠시 뒤 같은 화면에 표시되는 `https://` 주소로 접속합니다.

`index.html`을 더블클릭해 `file://`로 열면 지도 서버가 요청을 거부해 작동하지 않습니다.

## 사용한 서비스

- 지도와 검색: [OpenStreetMap](https://www.openstreetmap.org/copyright), [Nominatim](https://nominatim.org/) (공용 서버라 소규모 용도에 적합)
- 예비 검색: [Photon](https://photon.komoot.io/)
- 지도 라이브러리: [Leaflet](https://leafletjs.com/) 1.9.4 (BSD-2-Clause)

## 네이버 버전 (준비 중)

`naver/index.html`은 네이버 지도와 네이버 지역 검색을 쓰는 버전입니다. 설정이 끝나면 `index.html`을 대체합니다.

1. **지도 키**: 네이버 클라우드 플랫폼 Maps에서 Application을 등록하고(Dynamic Map, Geocoding, Reverse Geocoding 선택, 웹 서비스 URL `https://qlfgates.github.io`) Client ID를 `naver/index.html`의 `NAVER_MAP_KEY`에 넣습니다.
2. **검색 키**: 같은 콘솔의 NAVER API HUB에서 검색 API Application을 등록합니다. Client Secret은 저장소에 올리지 않습니다.
3. **중계 서버**: Cloudflare Workers에 `worker/worker.js`를 배포하고, Secret으로 `NAVER_ID`와 `NAVER_SECRET`(검색 키)을 저장한 뒤 Worker 주소를 `SEARCH_API`에 넣습니다.
