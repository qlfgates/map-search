// 카카오맵과 구글맵을 바꾸는 버튼
export default function MapSwitch({now, onSwitch}) {
  const button = (id, name) => <button type="button" id={'to-' + id} aria-pressed={now === id} onClick={() => now !== id && onSwitch()}>{name}</button>;
  return <div id="switch" role="group" aria-label="지도 바꾸기">{button('kakao', '카카오맵')}{button('google', '구글맵')}</div>;
}
