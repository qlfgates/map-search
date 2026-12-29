// 검색에 쓸 현재 위치. 알 수 없으면 null이다.
// ask가 false면 이미 위치 권한을 허용한 경우에만 쓰고, 권한을 묻는 창을 띄우지 않는다.
export async function currentPosition(ask = true) {
  if (!navigator.geolocation) return null;
  if (!ask) {
    const p = await navigator.permissions?.query({name: 'geolocation'}).catch(() => null);
    if (p?.state !== 'granted') return null;
  }
  return new Promise(ok => {
    setTimeout(() => ok(null), 10000);    // 권한 창에 답하지 않아도 검색은 계속한다.
    navigator.geolocation.getCurrentPosition(g => ok({lat: g.coords.latitude, lng: g.coords.longitude}), () => ok(null), {timeout: 8000, maximumAge: 300000});
  });
}
