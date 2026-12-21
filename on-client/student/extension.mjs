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
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
