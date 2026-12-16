import { createDevice } from './device.js';
const panel = document.querySelector('#device');
const deviceLabel = document.querySelector('#device-state');
const enroll = document.querySelector('#enroll');
const check = document.querySelector('#check');
const fingerprint = document.querySelector('#fingerprint');
let device, approved = false, checking = false;
function lock(message) {
  approved = false;
  revision++;
  workspace.hidden = true;
  list.replaceChildren();
  editor.reset();
  document.querySelector('#restore-result').textContent = '';
  deviceLabel.textContent = message;
}
async function signed(path, options) {
  const key = device;
  const headers = await key.sign(options.method,path,options.body ? JSON.parse(options.body) : null);
  if (device !== key) throw Error('세션이 변경되었습니다.');
  const response = await fetch(path,{...options,headers:{...options.headers,...headers}});
  if (device !== key) throw Error('세션이 변경되었습니다.');
  if (response.status === 401) showSession(null);
  if (response.status === 403 && (await response.clone().json()).error === 'DEVICE_NOT_APPROVED')
    lock('기기 승인을 다시 확인하세요.');
  return response;
}
async function checkDevice(requestApproval=false) {
  if (!current || checking) return;
  const session = current;
  checking = enroll.disabled = check.disabled = true;
  try {
    if (!device) {
      const key = await createDevice(session.user.id);
      if (current !== session) return;
      device = key;
      fingerprint.textContent = key.fingerprint;
    }
    const response = await signed('/api/device',{method:requestApproval?'POST':'GET',
      headers:{'X-Vault':'1'},cache:'no-store',redirect:'error'});
    if (!response.ok) throw Error();
    const {status} = await response.json();
    if (current !== session || !navigator.onLine) return;
    enroll.hidden = status !== 'expired';
    if (status !== 'approved') {
      lock(status === 'pending' ? '승인 대기 중' : status === 'revoked' ? '승인 회수됨' : '미등록 또는 만료됨');
      return;
    }
    deviceLabel.textContent = '서버 승인 완료';
    if (!approved) {
      approved = true;
      workspace.hidden = false;
      await refresh();
    }
  } catch {
    if (current === session) lock('승인 상태를 확인하지 못했습니다.');
  } finally {
    checking = enroll.disabled = check.disabled = false;
  }
}
enroll.onclick = () => checkDevice(true);
check.onclick = () => checkDevice();
setInterval(()=>{if (device && !document.hidden) void checkDevice();},30000);
window.addEventListener('offline',()=>lock('오프라인 상태입니다. 다시 연결해 주세요.'));
window.addEventListener('online',()=>checkDevice());
window.addEventListener('pagehide',()=>lock('승인 확인 필요'));
window.addEventListener('pageshow',event=>{if(event.persisted) void checkDevice();});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(()=>{});

const status = document.querySelector('#auth-status');
const form = document.querySelector('#login-form');
const submit = form.querySelector('button');
const email = document.querySelector('#login-email');
const password = document.querySelector('#login-password');
const logout = document.querySelector('#logout');
const errorMessage = document.querySelector('#auth-error');

function showError(message = '') {
  errorMessage.textContent = message;
  errorMessage.hidden = !message;
}

function showSession(session) {
  document.querySelector('#restore-result').textContent = '';
  status.textContent = session ? '로그인 상태입니다.' : '로그아웃 상태입니다.';
  form.hidden = Boolean(session);
  logout.hidden = !session;
  device = null;
  fingerprint.textContent = '';
  panel.hidden = !session;
  enroll.hidden = false;
  lock('기기 승인 필요');
  if (current?.user.id !== session?.user.id) {
    editor.reset();
    list.replaceChildren();
    showError();
  }
  current = session;
  revision++;

}

async function sessionRequest(method, body) {
  const response = await fetch('/api/session', {
    method, redirect: 'error', cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-Vault': '1' },
    body: body && JSON.stringify(body)
  });
  if (method === 'GET' && response.status === 401) return null;
  if (!response.ok) throw new Error(response.status === 401 ? '이메일과 비밀번호를 확인해 주세요.' : '로그인 요청에 실패했습니다.');
  const result = await response.json();
  return result.user ? result : null;
}

async function setupAuth() {
  form.onsubmit = async event => {
    event.preventDefault();
    submit.disabled = true;
    try {
      showSession(await sessionRequest('POST', { email: email.value.trim(), password: password.value }));
    } catch (error) {
      showError(error.message);
    } finally {
      password.value = '';
      submit.disabled = false;
    }
  };
  logout.onclick = async () => {
    logout.disabled = true;
    try {
      await sessionRequest('DELETE');
      showSession(null);
      email.value = '';
    } catch {
      showError('로그아웃에 실패했습니다. 다시 시도하세요.');
    } finally {
      logout.disabled = false;
    }
  };
  try {
    showSession(await sessionRequest('GET'));
  } catch {
    showSession(null);
    showError('세션을 확인할 수 없습니다.');
  }
}

const workspace = document.querySelector('#workspace');
const editor = document.querySelector('#editor');
const list = document.querySelector('#notes');
let current, editing, revision = 0;

editor.onreset = () => {
  editing = null;
  editor.querySelector('button').textContent = '추가';
};

async function request(method, id, body) {
  const response = await signed('/api/notes' + (id ? '/' + encodeURIComponent(id) : ''), {
    method, cache: 'no-store', redirect: 'error',
    headers: body ? { 'X-Vault': '1', 'Content-Type': 'application/json' } : { 'X-Vault': '1' },
    body: body && JSON.stringify(body)
  });
  if (response.status === 401) { showSession(null); showError('다시 로그인해 주세요.'); }
  if (!response.ok) throw new Error('메모 요청에 실패했습니다.');
  return (await response.json()).notes;
}

async function refresh() {
  const version = ++revision;
  try {
    const notes = await request('GET');
    if (!approved || version !== revision) return;
    list.replaceChildren(...notes.map(note => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const content = document.createElement('span');
      title.textContent = note.title;
      content.textContent = note.body;
      item.append(title, content);
      if (note.id) {
        const edit = document.createElement('button');
        edit.textContent = '수정';
        edit.onclick = () => {
          editing = note.id;
          editor.elements.title.value = note.title;
          editor.elements.body.value = note.body;
          editor.querySelector('button').textContent = '저장';
          editor.elements.title.focus();
        };
        const remove = document.createElement('button');
        remove.textContent = '삭제';
        remove.onclick = () => {
          if (confirm('이 메모를 삭제할까요?')) void change('DELETE', note.id);
        };
        item.append(edit, remove);
      }
      return item;
    }));
  } catch (error) {
    if (version === revision) {
      list.replaceChildren();
      showError(error.message);
    }
  }
}

async function change(method, id, body) {
  const session = current;
  if (!session) return;
  showError();
  editor.querySelector('button').disabled = true;
  try {
    await request(method, id, body);
    if (current !== session) return;
    if (method !== 'DELETE' || editing === id) editor.reset();
    await refresh();
  } catch (error) {
    if (current === session) showError(error.message);
  } finally {
    editor.querySelector('button').disabled = false;
  }
}
editor.onsubmit = event => {
  event.preventDefault();
  void change(editing ? 'PUT' : 'POST', editing, Object.fromEntries(new FormData(editor)));
};
void setupAuth();

const restore = document.querySelector('#restore');
restore.onclick = async () => {
  const session = current;
  if (!session || !confirm('13번 메모를 백업 시점으로 복원할까요?')) return;
  const result = document.querySelector('#restore-result');
  restore.disabled = true;
  result.textContent = '';
  try {
    const response = await signed('/api/restore', {
      method:'POST', redirect:'error', cache:'no-store',
      headers:{'X-Vault':'1','Content-Type':'application/json'},
      body:JSON.stringify({id:13})
    });
    if (!response.ok || (await response.json()).restored !== true) throw new Error();
    if (current !== session) return;
    result.textContent = '복원 완료';
    await refresh();
  } catch {
    if (current === session) result.textContent = '복원할 수 없습니다. 계정과 백업 상태를 확인하세요.';
  } finally {
    restore.disabled = false;
  }
};
