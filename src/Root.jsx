import {Suspense, lazy} from 'react';
import {FIREBASE} from './config.js';
import App from './App.jsx';

const Gate = lazy(() => import('./Gate.jsx'));

// 로그인을 켰으면 로그인한 뒤에, 아니면 바로 지도를 보여 준다.
export default function Root() {
  if (!FIREBASE && import.meta.env.MODE !== 'emulator') return <App />;
  return <Suspense fallback={<div className="gate"><p>불러오는 중…</p></div>}><Gate /></Suspense>;
}
