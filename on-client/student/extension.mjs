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
    renderDecision() { return '학생 구현 대기: 서버의 판정과 이유를 연결하세요.'; },
    renderEvents() { return '학생 구현 대기: 본인 접속·XDR 기록을 연결하세요.'; },
    renderStatus() { return '학생 구현 대기: 기기·세션·알림과 연결 점검 상태를 구분하세요.'; },
    renderVulnerabilities() { return '학생 구현 대기: 정확한 설치 버전·OSV 출처·조회 시각·부분 결과·조회 실패를 구분하세요.'; },
    renderAiConnection() { return '학생 구현 대기: 모델 응답 점검과 실제 사건 설명을 구분하고 AI 오류·취소·수동 복구를 안내하세요.'; },
    renderExplanation() { return '학생 구현 대기: 선택한 사건의 근거·규칙·현재 상태와 AI 설명을 연결하세요. 제안은 자동 실행하지 않습니다.'; },
    renderAction() { return '학생 구현 대기: 현재 사건·조치·실제 대상·사람 확인·ACK와 원천 효과·unknown을 구분하세요.'; },
  };
}
