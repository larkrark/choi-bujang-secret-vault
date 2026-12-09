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

void setupAuth();
