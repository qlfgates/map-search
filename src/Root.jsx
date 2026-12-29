import {Suspense, lazy} from 'react';
import {USE_LOGIN} from './config.js';
import Maps from './Maps.jsx';

const Gate = lazy(() => import('./Gate.jsx'));

// 로그인을 켰으면 로그인한 뒤에, 아니면 바로 지도를 보여 준다.
export default function Root() {
  if (!USE_LOGIN) return <Maps />;
  return <Suspense fallback={<div className="gate"><p>불러오는 중…</p></div>}><Gate /></Suspense>;
}
