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

## 카카오맵 버전 (준비 중)

`kakao/index.html`은 카카오맵과 카카오 장소 검색을 쓰는 버전입니다. 키를 설정하고 확인한 뒤 `index.html`을 대체합니다.

1. [카카오 디벨로퍼스](https://developers.kakao.com)에서 앱을 만들고 카카오맵 사용 설정을 켭니다.
2. **플랫폼 키 → JavaScript 키**의 JavaScript SDK 도메인에 `https://qlfgates.github.io`를 등록합니다.
3. JavaScript 키를 `kakao/index.html`의 `KAKAO_KEY`에 넣습니다. REST API 키와 어드민 키는 저장소에 올리지 않습니다.
