import {Suspense, lazy, useState} from 'react';
import App from './App.jsx';

const GoogleApp = lazy(() => import('./GoogleApp.jsx'));

// 카카오맵 화면과 구글맵 화면 중 하나만 보여 준다. 구글 약관상 구글 장소 정보는 다른 회사 지도와 함께 보여 줄 수 없다.
// 검색어와 지역은 주소창(#)으로 넘긴다.
export default function Maps(props) {
  const [google, setGoogle] = useState(false);
  if (!google) return <App {...props} onSwitch={() => setGoogle(true)} />;
  return <Suspense fallback={<div className="gate"><p>불러오는 중…</p></div>}><GoogleApp account={props.account} onSwitch={() => setGoogle(false)} /></Suspense>;
}
