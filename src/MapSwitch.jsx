import Dropdown from './Dropdown.jsx';

// 지도 왼쪽 아래의 지도 선택 목록. 처음에는 항상 카카오맵이다(Maps.jsx).
const NAMES = {kakao: '카카오맵', google: '구글맵'};
export default function MapSwitch({now, onSwitch}) {
  return <Dropdown id="switch" label={NAMES[now]} hint={`지도 선택: 지금 ${NAMES[now]}`} items={Object.entries(NAMES).map(([id, text]) => ({id: 'to-' + id, text, on: id === now, run: () => { if (id !== now) onSwitch(); }}))} />;
}
