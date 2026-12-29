// Firebase 연결. 로그인을 켰을 때만 불러온다.
import {initializeApp} from 'firebase/app';
import {connectAuthEmulator, getAuth} from 'firebase/auth';
import {connectFirestoreEmulator, getFirestore} from 'firebase/firestore';
import {FIREBASE} from './config.js';

const test = import.meta.env.MODE === 'emulator';    // 내 컴퓨터의 에뮬레이터로 시험할 때
const app = initializeApp(test ? {apiKey: 'demo', authDomain: 'localhost', projectId: 'demo-map'} : FIREBASE);
export const auth = getAuth(app);
export const db = getFirestore(app);
auth.languageCode = 'ko';
if (test) {
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', {disableWarnings: true});
  connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
