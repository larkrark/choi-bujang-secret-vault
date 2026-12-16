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
  status.textContent = session ? '로그인 상태입니다.' : '로그아웃 상태입니다.';
  form.hidden = Boolean(session);
  logout.hidden = !session;
  workspace.hidden = !session;
  if (current?.user.id !== session?.user.id) {
    editor.reset();
    list.replaceChildren();
    showError();
  }
  current = session;
  revision++;
  if (session) void refresh();
}

async function setupAuth() {
  try {
    const response = await fetch('/auth-config.json', { cache: 'no-store' });
    if (!response.ok) throw new Error('auth config unavailable');
    const config = await response.json();
    if (!config) {
      status.textContent = '로그인에 필요한 Supabase 공개 설정이 없습니다.';
      return;
    }
    const { auth } = globalThis.supabase.createClient(config.url, config.publishableKey);
    auth.onAuthStateChange((_event, session) => showSession(session));

    form.addEventListener('submit', async event => {
      event.preventDefault();
      submit.disabled = true;
      showError();
      try {
        const { error } = await auth.signInWithPassword({
          email: email.value.trim(),
          password: password.value,
        });
        if (error) {
          const reasons = {
            invalid_credentials: '이메일 또는 비밀번호가 올바르지 않습니다.',
            email_not_confirmed: '이메일 인증을 먼저 완료해 주세요.',
            over_request_rate_limit: '로그인 요청이 너무 많습니다. 잠시 후 다시 시도하세요.',
          };
          showError(Object.hasOwn(reasons, error.code) ? reasons[error.code] : '로그인 서비스가 요청을 처리할 수 없습니다.');
        }
      } catch {
        showError('로그인 서비스에 연결할 수 없습니다.');
      } finally {
        password.value = '';
        submit.disabled = false;
      }
    });

    logout.addEventListener('click', async () => {
      logout.disabled = true;
      showError();
      try {
        const { error } = await auth.signOut();
        if (error) showError('로그아웃에 실패했습니다. 다시 시도하세요.');
      } catch {
        showError('로그아웃 서비스에 연결할 수 없습니다.');
      } finally {
        logout.disabled = false;
      }
    });
  } catch {
    status.textContent = '로그인 화면을 초기화할 수 없습니다.';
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
  const response = await fetch('/api/notes' + (id ? '?id=' + encodeURIComponent(id) : ''), {
    method, cache: 'no-store', redirect: 'error',
    headers: { Authorization: 'Bearer ' + current.access_token, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body)
  });
  if (!response.ok) throw new Error(response.status === 401 ? '다시 로그인해 주세요.' : '메모 요청에 실패했습니다.');
  return (await response.json()).notes;
}

async function refresh() {
  const version = ++revision;
  try {
    const notes = await request('GET');
    if (version !== revision) return;
    list.replaceChildren(...notes.map(note => {
      const item = document.createElement('li');
      const title = document.createElement('strong');
      const content = document.createElement('span');
      title.textContent = note.title;
      content.textContent = note.content;
      item.append(title, content);
      if (note.id) {
        const edit = document.createElement('button');
        edit.textContent = '수정';
        edit.onclick = () => {
          editing = note.id;
          editor.elements.title.value = note.title;
          editor.elements.content.value = note.content;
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
  void change(editing ? 'PATCH' : 'POST', editing, Object.fromEntries(new FormData(editor)));
};
void setupAuth();
