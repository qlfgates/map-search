import {useState} from 'react';
import {GoogleAuthProvider, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signInWithEmailAndPassword, signInWithPopup} from 'firebase/auth';
import {auth} from './firebase.js';

const ERRORS = {
  'auth/invalid-credential': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/wrong-password': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/user-not-found': '이메일 또는 비밀번호가 맞지 않습니다.',
  'auth/invalid-email': '이메일 주소를 확인해 주세요.',
  'auth/email-already-in-use': '이미 가입한 이메일입니다. 로그인하거나 비밀번호를 다시 설정해 주세요.',
  'auth/weak-password': '비밀번호를 8자 이상으로 정해 주세요.',
  'auth/password-does-not-meet-requirements': '비밀번호를 더 길고 복잡하게 정해 주세요.',
  'auth/too-many-requests': '시도가 너무 많습니다. 잠시 뒤 다시 해 주세요.',
  'auth/user-disabled': '사용이 중지된 계정입니다.',
  'auth/popup-blocked': '브라우저가 로그인 창을 막았습니다. 팝업을 허용해 주세요.',
  'auth/network-request-failed': '인터넷 연결을 확인해 주세요.',
  'auth/operation-not-allowed': 'Firebase에서 이 로그인 방법을 켜야 합니다.',
  'auth/unauthorized-domain': 'Firebase의 승인된 도메인에 이 사이트 주소를 추가해야 합니다.',
};
const CLOSED = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request'];
const back = () => ({url: location.origin + location.pathname + location.search});    // 메일의 링크를 누른 뒤 돌아올 주소

export default function Login() {
  const [joining, setJoining] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState({text: ''});

  // 로그인에 성공하면 Gate가 다음 화면으로 넘긴다.
  async function run(work, done = '') {
    setBusy(true); setMessage({text: ''});
    try { await work(); setMessage({text: done}); } catch (e) {
      if (!CLOSED.includes(e.code)) setMessage({text: ERRORS[e.code] || '로그인하지 못했습니다. 잠시 뒤 다시 해 주세요.', bad: true});
    } finally { setBusy(false); }
  }
  function submit(e) {
    e.preventDefault();
    if (joining && password.length < 8) return setMessage({text: ERRORS['auth/weak-password'], bad: true});
    run(async () => {
      if (!joining) return signInWithEmailAndPassword(auth, email.trim(), password);
      const {user} = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await sendEmailVerification(user, back()).catch(console.warn);    // 실패하면 다음 화면에서 다시 보낼 수 있다.
    });
  }
  function reset() {
    if (!email.trim()) return setMessage({text: '비밀번호를 다시 설정할 이메일을 먼저 적어 주세요.', bad: true});
    run(() => sendPasswordResetEmail(auth, email.trim(), back()).catch(e => { if (e.code !== 'auth/user-not-found') throw e; }), '가입한 이메일이면 비밀번호 재설정 메일이 도착합니다.');
  }

  return (
    <main className="gate">
      <div className="card">
        <h1>장소 지도 검색</h1>
        <p>{joining ? '가입한 뒤 관리자가 허용하면 사용할 수 있습니다.' : '허용된 계정으로 로그인해 주세요.'}</p>
        <button type="button" id="google" disabled={busy} onClick={() => run(() => signInWithPopup(auth, new GoogleAuthProvider()))}>Google 계정으로 계속하기</button>
        <p className="or">또는</p>
        <form onSubmit={submit}>
          <label htmlFor="email">이메일</label>
          <input id="email" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          <label htmlFor="password">비밀번호{joining && ' (8자 이상)'}</label>
          <input id="password" type="password" required autoComplete={joining ? 'new-password' : 'current-password'} value={password} onChange={e => setPassword(e.target.value)} />
          <p role="status" className={message.bad ? 'bad' : ''}>{message.text}</p>
          <button className="main" disabled={busy}>{busy ? '확인하는 중…' : joining ? '가입하기' : '로그인'}</button>
        </form>
        <div className="more">
          <button type="button" onClick={() => { setJoining(!joining); setMessage({text: ''}); }}>{joining ? '로그인으로 돌아가기' : '이메일로 가입하기'}</button>
          {!joining && <button type="button" disabled={busy} onClick={reset}>비밀번호 재설정</button>}
        </div>
        <details>
          <summary>계정에 저장되는 정보</summary>
          <p>이메일, 저장한 장소의 ID, 검색어와 고른 지역, 검색한 시간, 눌러 본 장소의 ID, 장소를 저장할 때의 내 위치(약 10m 단위)를 Google Firebase에 보관합니다. 기기 사이에서 목록을 함께 보는 데만 씁니다. 저장한 장소와 검색 기록은 화면에서 언제든 지울 수 있습니다.</p>
        </details>
      </div>
    </main>
  );
}
