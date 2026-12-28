# 장소 지도 검색

장소 이름이나 주소로 검색해 카카오맵에 표시하는 웹페이지입니다. `index.html` 하나로 작동합니다.

**https://qlfgates.github.io/map-search/**

## 카카오 키

`index.html`의 `KAKAO_KEY`는 카카오 디벨로퍼스의 JavaScript 키입니다. 웹페이지에 공개되는 키이며, **앱 → 플랫폼 키 → JavaScript 키**의 JavaScript SDK 도메인에 등록한 주소에서만 작동합니다.

- 사이트 주소가 바뀌면 새 주소를 JavaScript SDK 도메인에 추가해야 합니다.
- `index.html`을 더블클릭해 `file://`로 열면 작동하지 않습니다.
- REST API 키와 어드민 키는 저장소에 올리지 않습니다.
