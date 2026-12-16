import {randomUUID} from 'node:crypto';
// The student changes this check as each stage adds an attack to the same app.
// Never return tokens, private keys, real names, or note bodies.
export async function runAttackChecks(config) {
  if (config.step === 12) {
    const cases = [
      ['static_note_removal','HTTP 404','/data.json'],
      ['anonymous_note_read','HTTP 401','/api/notes'],
      ['unregistered_device','deny'],
      ['combined_risk','step_up'],
      ['resource_scope','deny'],
      ['burst_read','propose_revocation'],
      ['anonymous_restore','HTTP 401'],
      ['anonymous_enrollment','HTTP 401'],
      ['operations_summary','HTTP 200','/api/operations']
    ];
    const attempts = [];
    for (const [attackId,expected,path] of cases) {
      let observed = 'not_run';
      if (path) {
        const response = await fetch(new URL(path,deploymentUrl(config)).href,{
          method:'GET',redirect:'error',signal:AbortSignal.timeout(10000),
          alephEvidence:{caseId:attackId,requestKey:'probe'}
        });
        observed = 'HTTP ' + response.status;
      }
      attempts.push({attackId,expected,observed});
    }
    return attempts;
  }
  if (config.step === 11) {
    const previous = await runAttackChecks({ ...config, step: 10 });
    return [...previous, {attackId:'anonymous_enrollment', expected:'HTTP 401',
      observed:'not_run'}];
  }
  if (config.step === 10) {
    const previous = await runAttackChecks({ ...config, step: 9 });
    if (config.restoreRoute !== '/api/restore') throw Error('Invalid restore route');
    return [...previous, {attackId:'anonymous_restore', expected:'HTTP 401',
      observed:'not_run'}];
  }
  if (config.step === 9) {
    const { detect } = await import('./detect.mjs');
    const events = Array.from({ length: 121 }, (_, i) => ({
      at: new Date(Date.UTC(2026, 9, 1) + i * 2000).toISOString(),
      method: 'GET', identity: { sub: 'fixture' },
    }));
    const normal = detect(events.slice(0, 120));
    const burst = detect(events);
    return [...await runAttackChecks({ ...config, step: 8 }), {
      attackId: 'burst_read', expected: '로컬 120건 observe / 121건 propose_revocation',
      observed: '로컬 120건 ' + normal.action + ' / 121건 ' + burst.action,
    }];
  }
  if (config.step === 8) {
    const { decide } = await import('./decider.mjs');
    const { fixtureRequests } = await import('../scripts/fixture-7.mjs');
    const { normal } = fixtureRequests();
    const list = await decide({ ...normal, route: 'GET /notes', path: '/notes' });
    const write = await decide({ ...normal, service: 'notices', method: 'PUT',
      route: 'PUT /notices/:id', path: '/notices/demo' });
    return [...await runAttackChecks({ ...config, step: 7 }), {
      attackId: 'resource_scope', expected: '로컬 목록 및 공지 수정 deny / deny',
      observed: '로컬 목록 및 공지 수정 ' + list.decision + ' / ' + write.decision,
    }];
  }
  if (config.step === 7) {
    const { decide } = await import('./decider.mjs');
    const { fixtureRequests } = await import('../scripts/fixture-7.mjs');
    const { suspicious } = fixtureRequests();
    const before = await decide(suspicious);
    const after = await decide({ ...suspicious, requestId: randomUUID(),
      stepUp: { verified: true, authAgeSeconds: 60 } });
    return [...await runAttackChecks({ ...config, step: 6 }), {
      attackId: 'combined_risk',
      expected: '로컬 가상 요청 step_up → allow',
      observed: '로컬 가상 요청 ' + before.decision + ' → ' + after.decision,
    }];
  }
  if (config.step === 6) {
    const { decide } = await import('./decider.mjs');
    const { fixtureRequests } = await import('../scripts/fixture-7.mjs');
    const { normal } = fixtureRequests();
    const result = await decide({ ...normal, deviceRegistered: false });
    return [...await runAttackChecks({ ...config, step: 5 }), {
      attackId: 'unregistered_device',
      expected: '로컬 가상 요청 deny device_not_registered',
      observed: '로컬 가상 요청 ' + result.decision + ' ' + result.reasonCode,
    }];
  }
  if ([2, 3, 4, 5].includes(config.step)) {
    const checks = [
      { attackId: 'static_note_removal', expected: '/data.json은 404 또는 메모 0건' },
      { attackId: config.step >= 3 ? 'anonymous_note_read' : 'public_notes_api', expected: config.step >= 3 ? '비로그인 요청은 HTTP 401' : '비로그인 API는 가상 메모 4건 반환' },
    ];
    const app = deploymentUrl(config);
    return Promise.all(checks.map(async (check, index) => {
      const path = index === 0 ? '/data.json' : '/api/notes';
      try {
        const response = await fetch(new URL(path, app), {
          redirect: 'error', signal: AbortSignal.timeout(10000),
        });
        const data = response.ok ? await response.json().catch(() => null) : null;
        const count = Array.isArray(data?.notes) ? data.notes.length : null;
        return { ...check, observed: `HTTP ${response.status}` + (count === null ? '' : `, 메모 ${count}건`) };
      } catch {
        return { ...check, observed: '요청 실패 (응답 확인 불가)' };
      }
    }));
  }
  if (config.step !== 1) throw new Error('이 단계의 공격 점검을 src/attack-check.mjs에 구현해 주세요.');
  const app = deploymentUrl(config);
  if (typeof config.sampleMarker !== 'string' || !config.sampleMarker) throw new Error('가상 메모의 확인 표시를 넣어 주세요.');
  const response = await fetch(new URL('/data.json', app), {
    redirect: 'error', signal: AbortSignal.timeout(10000),
  });
  let visible = false;
  if (response.ok) {
    try {
      const data = await response.json();
      visible = data?.sampleMarker === config.sampleMarker && Array.isArray(data.notes)
        && data.notes.length > 0;
    } catch {
      // A non-JSON response is a failed check, not a successful deployment.
    }
  }
  return [{ attackId: 'anonymous_note_read', expected: '비로그인 화면에서 가상 메모를 확인',
    observed: visible ? '비로그인 요청에서 공개 가상 메모 확인 표시가 보임' : `비로그인 요청에서 확인 표시가 보이지 않음 (HTTP ${response.status})` }];
}

function deploymentUrl(config) {
  let app;
  try {
    app = new URL(config.publicAppUrl);
  } catch {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  if (app.protocol !== 'https:' || app.username || app.password || app.search || app.hash
      || app.pathname !== '/' || app.hostname.endsWith('.example')) {
    throw new Error('aleph.config.json의 실제 배포 주소를 먼저 넣어 주세요.');
  }
  return app;
}
