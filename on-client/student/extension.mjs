function safeAiText(text) {
  if (typeof text !== 'string' || !text.trim() ||
      /bearer\s|(?:token|password|secret|api[-_ ]?key)\s*[:=]|sk-[\w-]{8,}|eyJ[\w-]+\.|gh[pous]_|private key|https?:\/\/|stack trace/i.test(text)) return '세부 내용 확인 불가';
  return text;
}
function safeAiCode(code) {
  return typeof code === 'string' && /^[A-Z][A-Z0-9_]{1,63}$/.test(code) ? code : 'AI_REQUEST_UNVERIFIED';
}

// 이 파일은 학생이 같은 프로젝트에서 이어서 구현합니다.
// 제공 UI를 받은 것만으로 단계 완료를 인정하지 않습니다.
export function createStudentView() {
  return {
    renderIdentity({ me, devices, sessions } = {}) {
      const root = document.createElement('section');
      const value = v => String(v ?? '').trim() || '확인 불가';
      const deviceState = s => ({ compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족' })[s] ?? '확인 불가';
      const sessionState = s => ({ active: '활성', expired: '만료', revoked: '철회됨' })[s] ?? '확인 불가';
      function section(title, input, render) {
        const box = document.createElement('section');
        root.append(box);
        function line(text, tag = 'p') {
          const node = document.createElement(tag);
          node.textContent = text;
          box.append(node);
        }
        const mode = { demo: '예제 자료', disconnected: '연결 없음', unknown: '확인 불가' }[input?.mode];
        line(mode ? title + ' · ' + mode : title, 'h4');
        if (input?.status === 'loading') return line('불러오는 중');
        if (input?.status === 'error') return line('연결 실패: ' + value(input.error?.message));
        if (input?.status !== 'ok' || !input.data) return line('확인 불가');
        render(input.data, line);
      }
      function summarize(input, states, target, unit) {
        const prefix = input?.mode === 'demo' ? '[예제] ' : '';
        if (input?.status !== 'ok' || !Array.isArray(input.data) ||
            ['unknown', 'disconnected'].includes(input.mode)) return '확인 불가';
        const unknown = input.data.filter(row => !states.includes(row?.status)).length;
        const count = input.data.filter(row => row?.status === target).length;
        return prefix + count + unit + ' / 전체 ' + input.data.length + unit +
          (unknown ? ' (상태 미확인 ' + unknown + unit + ')' : '');
      }
      const summary = document.createElement('p');
      summary.textContent = '기준 미충족 기기 · ' +
        summarize(devices, ['compliant', 'noncompliant'], 'noncompliant', '대') +
        ' | 활성 세션 · ' + summarize(sessions, ['active', 'expired', 'revoked'], 'active', '개');
      const device = d => value(d?.label) + ' (' + value(d?.id) + ') · ' + deviceState(d?.status);
      const session = s => value(s?.id) + ' · ' + sessionState(s?.status);
      section('현재 접속', me, ({ user, device: pc, session: current }, line) => {
        line('사용자 · ' + value(user?.label) + ' (' + value(user?.id) + ')');
        line('현재 기기 · ' + device(pc));
        line('현재 세션 · ' + session(current));
      });
      function list(format, empty) {
        return (rows, line) => {
          if (!Array.isArray(rows)) return line('확인 불가');
          if (!rows.length) return line(empty);
          for (const row of rows) line(format(row));
        };
      }
      section('내 기기', devices, list(device, '등록된 기기가 없습니다.'));
      section('내 세션', sessions, list(session, '표시할 세션이 없습니다.'));
      root.append(summary);
      if (me?.mode === 'disconnected') {
        const hint = document.createElement('p');
        hint.textContent = '서버·에이전트 미연결 · SDP 상태 확인 불가. 연결 어댑터를 확인한 뒤 새로고침하세요. 네트워크 구성 개수만으로 인터넷 연결 여부는 확인할 수 없습니다.';
        root.append(hint);
      }
      return root;
    },
    renderDecision({ status, mode, data, error, appId } = {}) {
      const box = document.createElement('section');
      const line = (text, tag = 'p') => {
        const node = document.createElement(tag);
        node.textContent = text;
        box.append(node);
      };
      const value = v => typeof v === 'string' && v.trim() ? v : '확인 불가';
      if (mode === 'demo') line('예제 자료');
      if (mode === 'disconnected') line('연결 없음');
      if (mode === 'unknown') line('연결 상태 확인 불가');
      if (status === 'idle') {
        line('업무 앱을 골라 접속을 요청하세요.');
        return box;
      }
      line('업무 앱 · ' + value(appId || data?.appId), 'h4');
      if (status === 'loading') {
        line('접근 판정 확인 중');
      } else if (status === 'error') {
        line('요청 실패: ' + value(error?.message));
        line('접근 거부 판정이 아닙니다. 연결 상태를 확인하고 다시 요청하세요.');
      } else if (status === 'ok' && data && (!appId || appId === data.appId)) {
        switch (data.decision) {
          case 'allow':
            line('접근 허용(allow)', 'strong');
            line('정책상 허용입니다. 실제 앱 접속 여부는 별도로 확인하세요.');
            break;
          case 'deny':
            line('접근 거부(deny)', 'strong');
            break;
          case 'challenge':
            line('추가 확인 필요(challenge)', 'strong');
            line('별도 인증 절차가 필요합니다. 이 앱은 확인 절차를 대신하지 않습니다.');
            break;
          case 'unknown':
          default:
            line('판정 확인 불가(unknown)', 'strong');
        }
        line('판정 이유 · ' + value(data.reason));
        line('판정 시각 · ' + value(data.checkedAt));
      } else {
        line('판정 확인 불가(unknown)');
      }
      return box;
    },
    renderEvents({ status, mode, data, error } = {}) {
      function add(parent, tag, text) {
        const node = document.createElement(tag);
        if (text != null) node.textContent = text;
        parent.append(node);
        return node;
      }
      const root = document.createElement('section');
      add(root, 'h3', '내 최근 보안 기록 · 최대 40건');
      if (mode === 'demo') add(root, 'p', '예제 자료');
      if (mode === 'disconnected') add(root, 'p', '연결 없음');
      if (mode === 'unknown') add(root, 'p', '연결 상태 확인 불가');
      if (status === 'loading' || status === 'idle') {
        add(root, 'p', '기록을 불러오는 중');
        return root;
      }
      if (status !== 'ok' || !Array.isArray(data)) {
        add(root, 'p', '기록을 불러오지 못했습니다: ' + (error?.message || '확인 불가'));
        return root;
      }
      const rows = [...data].sort((a,b) => Date.parse(b.at) - Date.parse(a.at));
      const labels = {
        kind: { access: '접속 기록', xdr: 'XDR 경보' },
        access: { allowed: '허용됨', denied: '거부됨' },
        session: { active: '활성', expired: '만료', revoked: '회수됨' },
        device: { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족' }
      };
      function describe(key, value) {
        return Object.hasOwn(labels[key], value)
          ? labels[key][value] + '(' + value + ')' : '확인 불가(unknown)';
      }
      const filters = add(root, 'div');
      function filter(name, get, format) {
        const label = add(filters, 'label', name + ' ');
        const select = add(label, 'select');
        select.setAttribute('aria-label', name);
        add(select, 'option', '전체').value = 'all';
        for (const value of new Set(rows.map(get).filter(Boolean))) {
          add(select, 'option', format(value)).value = value;
        }
        select.addEventListener('change', draw);
        return event => select.value === 'all' || select.value === get(event);
      }
      const matches = [
        filter('기록 종류', e => e.kind, v => describe('kind', v)),
        filter('업무 앱', e => e.appId, v => v),
        filter('접속 상태', e => e.state?.access, v => describe('access', v))
      ];
      const count = add(root, 'p');
      count.setAttribute('aria-live', 'polite');
      const list = add(root, 'div');
      function draw() {
        list.replaceChildren();
        const visible = rows.filter(e => matches.every(test => test(e)));
        count.textContent = visible.length ? '표시 ' + visible.length + '건 / 전체 ' + rows.length + '건' : '표시할 기록이 없습니다.';
        let selected;
        for (const event of visible) {
          const row = add(list, 'article');
          row.setAttribute('data-student-event-id', event.id);
          const app = event.appId || '앱 확인 불가';
          add(row, 'h4', describe('kind', event.kind) + ' · ' + event.id);
          add(row, 'p', event.at + ' · ' + app);
          add(row, 'p', event.summary);
          const button = add(row, 'button', event.id + ' 상세');
          button.type = 'button';
          button.setAttribute('aria-expanded', 'false');
          button.addEventListener('click', () => {
            const closing = selected?.button === button;
            if (selected) {
              selected.detail.remove();
              selected.button.setAttribute('aria-expanded', 'false');
              selected = null;
            }
            if (closing) return;
            const detail = add(row, 'section');
            detail.setAttribute('data-student-event-detail', event.id);
            button.setAttribute('aria-expanded', 'true');
            selected = { button, detail };
            add(detail, 'h4', '사건 ID · ' + event.id + ' / 업무 앱 · ' + app);
            for (const [title, items] of [['근거', event.evidence], ['규칙', event.rules]]) {
              add(detail, 'strong', title);
              if (!items?.length) add(detail, 'p', '제공된 항목 없음');
              for (const item of items ?? []) add(detail, 'p', item.id + ' · ' + item.text);
            }
            add(detail, 'p', '접속 상태 · ' + describe('access', event.state?.access));
            add(detail, 'p', '세션 상태 · ' + describe('session', event.state?.session));
            add(detail, 'p', '기기 상태 · ' + describe('device', event.state?.device));
            if (event.supportedActions?.length) {
              add(detail, 'p', '아직 지원하지 않는 조치입니다. 조치 실행 연결은 준비 중입니다.');
              for (const action of event.supportedActions) {
                const unavailable = add(detail, 'button', action + ' 미지원');
                unavailable.type = 'button';
                unavailable.disabled = true;
              }
            }
          });
        }
      }
      draw();
      return root;
    },
    renderStatus({ devices, sessions, notifications = [], diagnostics, mode } = {}) {
      const root = document.createElement('section');
      function put(tag, text) {
        const node = document.createElement(tag);
        node.textContent = text;
        root.append(node);
        return node;
      }
      const line = text => put('p', text);
      function safe(value) {
        if (typeof value !== 'string' || !value.trim()) return '확인 불가';
        if (/bearer\s|api[-_ ]?key|password|secret|token|비밀번호|인증 키|토큰|sk-[\w-]{8,}|eyJ[\w-]+\.|gh[pous]_|private key/i.test(value)) return '민감 정보 제외';
        return value;
      }
      function pending(name, input) {
        if (input?.status === 'ok' && input.data != null) return false;
        if (input?.status === 'loading') line(name + ' 불러오는 중');
        else if (input?.status === 'idle') line(name + ' 조회 전 · 아래 도움정보 불러오기를 누르세요.');
        else {
          const timeout = /timeout|시간.*초과/i.test([input?.error?.code, input?.error?.message].join(' '));
          line((name === '도움정보' ? name : name + ' 정보') + '를 불러오지 못했습니다. ' + (timeout ? '시간 초과 · ' : '') + safe(input?.error?.message));
          line(name === '도움정보' ? '다시 시도하려면 도움정보 불러오기를 직접 누르세요.'
            : '다시 시도하려면 위쪽 다시 불러오기 버튼을 직접 누르세요.');
        }
        return true;
      }
      if (mode === 'demo') line('예제 자료');
      if (mode === 'disconnected') line('연결 없음');
      if (mode === 'unknown') line('연결 상태 확인 불가');
      function list(name, input, labels, title) {
        if (pending(name, input)) return;
        if (!Array.isArray(input.data)) return line(name + ' 확인 불가');
        if (!input.data.length) return line('표시할 ' + name + ' 정보가 없습니다.');
        for (const item of input.data) {
          const label = Object.hasOwn(labels, item.status) ? labels[item.status] : '확인 불가';
          line(safe(title(item)) + ' · ' + label + '(' + safe(item.status) + ')');
        }
      }
      put('h4', '등록 기기 · 최대 100대');
      list('기기', devices, { compliant: '보안 기준 충족', noncompliant: '보안 기준 미충족' }, d => d.label || d.id);
      put('h4', '현재 세션 · 지금 검증된 연결 한 개만 표시합니다.');
      list('세션', sessions, { active: '활성', expired: '만료', revoked: '회수됨' }, s => s.id);
      put('h4', '주의 알림');
      if (!notifications.length) line('주의할 알림이 없습니다.');
      for (const { resource, code, message } of notifications) {
        line(safe(resource) + ' · ' + safe(code) + ' · ' + safe(message));
      }
      put('h4', '도움정보');
      const ready = !pending('도움정보', diagnostics);
      const report = [];
      if (ready) {
        const d = diagnostics.data;
        for (const [key, value] of [
          ['requestId', d.requestId], ['component', d.component], ['version', d.version],
          ['checkedAt', d.checkedAt], ['engine.mode', d.engine?.mode], ['engine.code', d.engine?.code]
        ]) {
          const entry = key + ': ' + safe(value);
          report.push(entry);
          line(entry);
        }
      }
      line('도움 요청에 사용할 위 여섯 항목만 복사합니다.');
      const copy = put('button', '도움정보 복사');
      copy.type = 'button';
      copy.disabled = !ready;
      const feedback = line('');
      feedback.setAttribute('role', 'status');
      copy.addEventListener('click', async () => {
        if (!ready) return;
        try {
          await navigator.clipboard.writeText(report.join('\n'));
          feedback.textContent = '도움정보를 복사했습니다.';
        } catch {
          feedback.textContent = '복사하지 못했습니다. 위 항목을 직접 확인하세요.';
        }
      });
      return root;
    },
    renderVulnerabilities({ status, mode, data, error } = {}) {
      // 제공 앱이 취소와 요청 순서를 검사한다. 매번 현재 입력만 새 요소로 그린다.
      const root = document.createElement('section');
      const add = (parent, tag, text) => {
        const node = document.createElement(tag);
        if (text != null) node.textContent = String(text);
        parent.append(node);
        return node;
      };
      const line = text => add(root, 'p', text);
      if (mode === 'demo') line('예제 자료');
      if (status === 'idle') line('설치 패키지 조회 전');
      else if (status === 'loading') line('설치 패키지 조회 중');
      else if (status !== 'ok' || !data) {
        line('조회 실패 · ' + safeAiText(error?.message));
        if (error?.code) line(safeAiCode(error.code));
        line('조회 결과를 확인할 수 없습니다. 「설치 패키지 조회」로 다시 시도하세요.');
      } else {
        const overall = new Map([
          ['complete', '승인된 대상 모두 조회'],
          ['partial', '일부 조회 실패 · 확인된 항목만 표시합니다.'],
          ['not_checked', '아직 조회 안 함 · 승인된 공개 조회 대상이 있는지 확인하세요.'],
          ['not_configured', '조회 준비 미완료 · 담당자의 조회 대상 프로젝트 설정이 필요합니다.'],
          ['unverifiable', 'lock 파일 확인 불가 · 설치 정보와 대조할 수 없습니다.']
        ]);
        line((overall.get(data.status) ?? '조회 상태 확인 불가') + ' (' + data.status + ')');
        for (const key of ['lockfileVersion', 'lockfileHash', 'checkedAt']) {
          if (data[key] != null) line(key + ' · ' + data[key]);
        }
        const rows = Array.isArray(data.packages) ? data.packages : [];
        if (rows.length) {
          const table = add(root, 'table');
          add(table, 'caption', '설치 패키지와 OSV 조회 결과');
          const header = add(add(table, 'thead'), 'tr');
          for (const label of ['패키지', '설치 버전', '조회 상태', '출처', '조회 시각', '항목 ID 및 수정 시각'])
            add(header, 'th', label).scope = 'col';
          const body = add(table, 'tbody');
          for (const pkg of rows) {
            const row = add(body, 'tr');
            const exact = typeof pkg.version === 'string' &&
              /^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/.test(pkg.version);
            row.setAttribute('data-student-package-name', pkg.name);
            if (exact) row.setAttribute('data-student-package-version', pkg.version);
            add(row, 'th', pkg.name).scope = 'row';
            add(row, 'td', exact ? pkg.version : '설치 버전 확인 불가');
            const items = pkg.vulnerabilities ?? [];
            let label = '조회 확인 불가';
            if (pkg.status === 'unverifiable' && items.length) label = '일부 확인·전체 조회 확인 불가';
            else if (pkg.status === 'known_vulnerabilities') label = '알려진 항목 있음';
            else if (pkg.status === 'none_found' && exact && !items.length)
              label = '이번 조회 범위에서 알려진 항목 없음 · 앱 전체의 안전을 보장하지 않습니다.';
            add(row, 'td', label + ' (' + pkg.status + ')');
            add(row, 'td', pkg.source);
            add(row, 'td', pkg.checkedAt);
            const list = add(row, 'td');
            for (const item of items)
              add(list, 'p', item.id + (item.modified != null ? ' · modified ' + item.modified : ''));
          }
        }
      }
      return root;
    },
    renderAiConnection({ status, mode, data, error, checkedAt } = {}) {
      const root = document.createElement('section');
      const line = text => {
        const p = document.createElement('p');
        p.textContent = text;
        root.append(p);
      };
      if (mode === 'demo') line('예제 자료');
      if (status === 'idle') line('AI 연결 점검 전');
      else if (status === 'loading') line('AI 연결 점검 중');
      else if (status === 'ok' && data?.transportChecked === true &&
               ['test', 'verified'].includes(data.audienceAuthorization)) {
        line(data.audienceAuthorization === 'test' ? '시험 연결 점검(test)' : '앱 권한 확인 후 점검(verified)');
        line('모델 수 · ' + data.modelCount);
        line('점검 시각 · ' + (checkedAt || '확인 불가'));
        line('연결만 점검했습니다. 사건 설명은 아직 실행하지 않았습니다. 보안 기록에서 별도로 요청하세요.');
      } else {
        const code = safeAiCode(error?.code);
        line(code + ' · ' + safeAiText(error?.message));
        const help = [
          [/CANCEL|ABORT/, '점검 취소됨. 이전 응답은 현재 결과가 아닙니다.'],
          [/PROVISION|UNVERIFIED|AUTHORIZATION_CHANGED|PENDING/, '권한 준비 중 또는 확인 불가입니다. 담당자에게 계정 연결과 앱 권한을 확인하세요.'],
          [/ACCESS_BLOCKED|FORBIDDEN|DENIED/, '접근 제한입니다. 계정 연결을 확인하고 담당자에게 권한을 문의하세요.'],
          [/AUTH|LOGIN/, '인증 실패입니다. 계정 연결을 다시 확인하고 담당자에게 문의하세요.'],
          [/RATE_LIMIT/, '요청 제한입니다. 잠시 뒤 직접 다시 점검하세요.'],
          [/BUDGET|LIMIT|QUOTA/, '반 사용량 또는 이용 한도를 담당자에게 확인하세요.'],
          [/SESSION_CLOSED|HOURS/, '이용 시간이 아닙니다. 수업 이용 시간을 확인하세요.'],
          [/TIMEOUT/, '응답 시간 초과입니다. 잠시 뒤 직접 다시 점검하세요.'],
          [/NETWORK|UNREACHABLE|OFFLINE|CONNECTION/, '네트워크 연결을 확인한 뒤 직접 다시 점검하세요.'],
          [/MODEL/, '사용 가능한 모델이 없습니다. 담당자에게 모델 허용 설정을 확인하세요.']
        ];
        line(help.find(([pattern]) => pattern.test(code))?.[1] ?? '확인 불가 · 담당자에게 계정과 앱 권한을 확인하세요.');
      }
      line('자동으로 재시도하지 않습니다. 다시 점검하려면 AI 연결 점검 버튼을 직접 누르세요.');
      return root;
    },
    renderExplanation({ event, explanation, checkedAt } = {}) {
      const root = document.createElement('section');
      const line = (text, tag = 'p') => {
        const item = document.createElement(tag);
        item.textContent = text;
        root.append(item);
      };
      const fail = reason => {
        const error = explanation?.error;
        const code = error?.code ? ' · ' + safeAiCode(error.code) : '';
        line('AI 설명 실패' + code + ' · ' + reason);
        if (error?.message) line(safeAiText(error.message));
        line('기록은 그대로입니다. AI 오류만으로 과제 실패가 되지 않습니다.');
        return root;
      };
      if (explanation?.status === 'error') {
        if (/EVIDENCE|INSUFFICIENT/.test(safeAiCode(explanation.error?.code)))
          return fail('근거 부족 또는 불일치로 설명을 사용할 수 없습니다.');
        return fail(explanation.error?.code === 'ON_AI_INVALID_OUTPUT'
          ? '근거가 맞지 않거나 이미 실행했다고 답한 설명은 사용할 수 없습니다.'
          : '연결 상태를 확인한 뒤 필요하면 직접 다시 요청하세요.');
      }
      if (!event?.id) {
        line('보안 기록에서 기록을 먼저 고르세요.');
        return root;
      }
      if (explanation?.status !== 'ok') {
        line(explanation?.status === 'loading' ? 'AI 설명 요청 중' : '선택한 기록의 설명을 요청하세요.');
        return root;
      }
      const data = explanation.data;
      if (!data || (data.eventId != null && data.eventId !== event.id))
        return fail('선택한 사건의 설명을 확인할 수 없습니다.');
      const evidence = new Map((event.evidence ?? []).map(e => [e.id, e.text]));
      const validRefs = ids => Array.isArray(ids) && ids.length > 0 &&
        new Set(ids).size === ids.length && ids.every(id => evidence.has(id));
      if (!validRefs(data.evidenceIds) || data.evidenceIds.length !== evidence.size ||
          evidence.size !== event.evidence.length)
        return fail('근거가 부족하거나 근거 ID가 현재 사건과 맞지 않아 설명을 사용할 수 없습니다.');
      if (data.executed !== false || data.requiresHumanConfirmation !== true)
        return fail('이미 실행했다고 답하거나 사람 확인이 빠진 설명은 사용할 수 없습니다.');
      const actions = event.supportedActions ?? [];
      if (!data.summary?.trim?.() || !Array.isArray(data.proposals) ||
          data.proposals.some(p => !p || !actions.includes(p.action) ||
            !validRefs(p.evidenceIds) || !p.reason?.trim?.()))
        return fail('제안의 근거 또는 지원 조치와 설명을 확인할 수 없습니다.');

      root.setAttribute('data-student-explanation-event', event.id);
      line('AI 설명(참고용)' + (explanation.mode === 'demo' ? ' · 예제' : ''), 'h4');
      line('사건 ID · ' + event.id);
      if (checkedAt) line('확인 시각 · ' + checkedAt);
      line(safeAiText(data.summary));
      line('인용한 근거', 'h5');
      for (const id of data.evidenceIds) line(id + ' — ' + safeAiText(evidence.get(id)));
      line('현재 규칙', 'h5');
      for (const rule of event.rules ?? []) line(rule.id + ' — ' + safeAiText(rule.text));
      if (!event.rules?.length) line('없음');
      line('확인되지 않은 현재 상태', 'h5');
      const labels = {access:'접속', session:'세션', device:'기기'};
      const unknown = Object.keys(labels).filter(key => event.state?.[key] === 'unknown');
      for (const key of unknown) line(labels[key] + ': 확인 불가(unknown)');
      if (!unknown.length) line('없음');
      line('조치 제안', 'h5');
      if (!data.proposals.length) line(actions.length
        ? 'AI가 제안한 조치가 없습니다.' : '원천이 지원하는 조치가 없어 제안이 없습니다(정상).');
      for (const proposal of data.proposals) {
        line(proposal.action + ' — ' + safeAiText(proposal.reason));
        line('근거 · ' + proposal.evidenceIds.join(', '));
        line('사람 확인이 필요하며 아직 실행되지 않았습니다.');
      }
      return root;
    },
    renderAction({ status, event, actionId, target, receipt, observation, message,
                   confirmationExpiresAt, error } = {}) {
      const root = document.createElement('section');
      const line = text => {
        const node = document.createElement('p');
        node.textContent = text;
        root.append(node);
      };
      const field = (label, value) => {
        if (value != null && value !== '') line(label + ' · ' + safeAiText(String(value)));
      };
      const mismatch = (given, current) => given != null && given !== current;
      const stale = receipt?.superseded === true || mismatch(receipt?.eventId, event?.id) ||
        mismatch(receipt?.actionId, actionId) || mismatch(receipt?.target?.id, target?.id) ||
        mismatch(receipt?.target?.generation, target?.generation) ||
        mismatch(observation?.receiptId, receipt?.receiptId);
      const current = stale ? null : receipt;
      if (event?.id) root.setAttribute('data-student-action-event', event.id);
      if (current?.requestId) root.setAttribute('data-student-action-request', current.requestId);
      field('사건 ID', event?.id);
      for (const item of event?.evidence ?? []) field('근거 ID', item.id);
      field('조치 actionId', actionId);
      field('실제 대상 target.id', target?.id);
      field('대상 세대 generation', target?.generation);
      field('요청 requestId', current?.requestId);
      field('접수 receiptId', current?.receiptId);
      field('버전 version', current?.version);
      const uncertain = () => line('결과 불명(unknown) · 성공 여부와 효과 유무를 판단할 수 없습니다. 중복 집행하지 말고 제공 화면에서 「원천 결과만 재조회」를 누르세요.');
      if (stale) {
        line('이전 조회 결과이거나 현재 사건·조치·대상과 접수 정보가 일치하지 않습니다.');
        uncertain();
        return root;
      }
      switch (status) {
        case 'idle':
          line('AI 조치 제안은 아직 미실행(idle) 상태입니다. 원천이 지원하는 조치가 없으면 준비 버튼이 표시되지 않습니다.');
          field('안내', message);
          break;
        case 'loading':
          line('조치 준비 또는 원천 결과 조회 중(loading)');
          break;
        case 'prepared':
          line('준비됨 · 미실행(prepared) · 실제 대상과 조치를 사람이 직접 확인해야 집행할 수 있습니다.');
          field('사람 확인 기한', confirmationExpiresAt);
          break;
        case 'executing':
          line('서버에 전달 중(executing) · 아직 결과가 없습니다. 중복 요청하지 마세요.');
          break;
        case 'pending':
          line('서버 접수·처리 중(pending) · ACK는 요청 접수만 뜻합니다. 효과는 아직 확인되지 않았습니다. 「원천 결과만 재조회」를 이용하세요.');
          break;
        case 'succeeded':
          if (observation?.effectApplied === true && observation.observedAt && current?.receiptId) {
            line('원천 효과 확인(succeeded) · effectApplied: true');
            field('관측 시각', observation.observedAt);
          } else uncertain();
          break;
        case 'denied':
        case 'failed':
          line(status === 'denied' ? '원천 거절(denied)' : '원천 처리 실패(failed)');
          field('사유', message || error?.message);
          break;
        case 'expired':
          line('사람 확인 기한 지남(expired) · 현재 대상을 확인하고 조치를 다시 준비하세요.');
          break;
        case 'error':
          line('요청 처리 안 됨(error)');
          if (error?.code) line(safeAiCode(error.code));
          field('사유', error?.message || message);
          break;
        default:
          uncertain();
      }
      if (current?.replayed === true) line('기존 요청의 응답입니다. 다시 집행하지 마세요.');
      line('「조치 화면 취소」는 이미 서버에 전달된 조치의 효과를 되돌리지 않습니다.');
      return root;
    },
  };
}
