import {useEffect, useState} from 'react';
import {onAuthStateChanged, sendEmailVerification, signOut} from 'firebase/auth';
import {doc, getDocFromServer} from 'firebase/firestore';
import {auth, db} from './firebase.js';
import {hasId, nameOf} from './account.js';
import {openCloud} from './cloud.js';
import Maps from './Maps.jsx';
import Login from './Login.jsx';

const logout = () => signOut(auth);

// 로그인 → (이메일 계정이면) 이메일 확인 → 허용된 계정인지 확인한 뒤에 지도를 보여 준다.
// 화면을 가리는 역할이고, 계정에 저장한 내용은 firestore.rules가 지킨다.
export default function Gate() {
  const [step, setStep] = useState({name: 'wait'});
  const [again, setAgain] = useState(0);
  const [sent, setSent] = useState('');

  useEffect(() => {
    let store, turn = 0;
    const off = onAuthStateChanged(auth, async user => {
      const mine = ++turn;
      store?.close(); store = null;
      if (!user) return setStep({name: 'login'});
      setStep({name: 'wait'});
      try {
        const sure = () => hasId(user) || user.emailVerified;    // 아이디로 가입하면 확인할 메일이 없다.
        if (!sure()) await user.reload();
        if (mine !== turn) return;
        if (!sure()) return setStep({name: 'verify', user});
        await user.getIdToken(true);    // 방금 이메일을 확인했으면 토큰에도 반영한다.
        const ok = (await getDocFromServer(doc(db, 'allowed', nameOf(user)))).exists();
        if (mine !== turn) return;
        if (!ok) return setStep({name: 'denied', user});
        const next = await openCloud(user.uid, () => setStep({name: 'denied', user}));
        if (mine !== turn) return next.close();
        store = next;
        setStep({name: 'ok', user, store});
      } catch (e) {
        console.warn(e);
        if (mine === turn) setStep({name: e.code === 'permission-denied' ? 'rules' : 'error', user});
      }
    });
    return () => { turn++; off(); store?.close(); };
  }, [again]);

  const retry = () => { setSent(''); setAgain(again + 1); };
  const resend = () => sendEmailVerification(step.user, {url: location.origin + location.pathname + location.search}).then(() => setSent('확인 메일을 다시 보냈습니다.'), () => setSent('메일을 보내지 못했습니다. 잠시 뒤 다시 눌러 주세요.'));

  if (step.name === 'ok') return <Maps key={step.user.uid} cloud={step.store} account={{name: nameOf(step.user), logout}} />;
  if (step.name === 'login') return <Login />;
  if (step.name === 'wait') return <div className="gate"><p role="status">확인하는 중…</p></div>;
  const [title, text] = {
    verify: ['이메일을 확인해 주세요', '메일로 보낸 링크를 누른 뒤 아래 버튼을 눌러 주세요. 메일이 없으면 스팸함도 확인해 주세요.'],
    denied: ['아직 허용되지 않은 계정입니다', '관리자에게 위의 아이디를 알려 주세요. 허용된 뒤 아래 버튼을 누르면 사용할 수 있습니다.'],
    // 규칙이 최신이면 허용되지 않은 계정도 자기 이름이 목록에 있는지는 볼 수 있다. 그것도 막히면 규칙이 옛것이다.
    rules: ['Firebase 규칙을 게시해야 합니다', '허용 목록을 확인할 수 없습니다. 관리자가 Firestore의 규칙 탭에 새 규칙을 붙여 넣고 게시한 뒤 아래 버튼을 눌러 주세요.'],
    error: ['연결하지 못했습니다', '인터넷 연결을 확인하고 다시 시도해 주세요.'],
  }[step.name];
  return (
    <main className="gate">
      <div className="card">
        <h1>{title}</h1>
        <p className="who">{nameOf(step.user)}</p>
        <p>{text}</p>
        <button type="button" className="main" onClick={retry}>{step.name === 'error' ? '다시 시도' : '다시 확인'}</button>
        {step.name === 'verify' && <button type="button" onClick={resend}>확인 메일 다시 받기</button>}
        <button type="button" onClick={logout}>다른 계정으로 로그인</button>
        <p role="status">{sent}</p>
      </div>
    </main>
  );
}
