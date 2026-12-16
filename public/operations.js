const checks = [
  ['1','공개 배포 정보','/aleph.json',200],
  ['2','정적 메모 비공개','/data.json',404],
  ['3','로그인 없는 목록','/api/notes',401],
  ['4','소유자 본인 / 타인',null,'200 / 403 또는 404'],
  ['5','원본 테이블 직접 조회',null,'권한 거부'],
  ['6','등록 / 미등록 기기',null,'허용 / 거부'],
  ['7','위험 신호와 재인증',null,'추가 인증 후 허용'],
  ['8','로그인 없는 공지','/api/notices',401],
  ['9','탐지 요약 (가상 입력)','/api/operations',200],
  ['10','비로그인 복원','/api/restore',401,'POST'],
  ['11','비로그인 기기 등록','/api/device',401,'POST']
];
const el = id => document.getElementById(id);
const run = el('verify');
function row(values) {
  const tr=el('measurements').insertRow();
  for (const value of values) tr.insertCell().textContent=value;
}
async function measure(active) {
  el('measurements').replaceChildren();
  el('summary').textContent='규칙 · 탐지 미확인 / 운영 회수 미확인 / 복구 버전 미확인';
  let count=0, matched=0;
  for (const [stage,label,path,expected,method='GET'] of checks) {
    const head=[stage,label,expected];
    if (!active || !path) { row([...head,'미실행','—','—']); continue; }
    try {
      const r=await fetch(path,{method,credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
      const data=r.ok && [1,9].includes(+stage) ? await r.json() : null;
      const id=data?.requestId || r.headers.get('x-vercel-id') || '미제공';
      const time=data?.checkedAt || new Date().toISOString();
      if(stage==='9' && data) {
        el('summary').textContent='판정 규칙 '+data.rules.length+'개 · '+data.rules.join(', ')+
          ' / 가상 조회 '+data.simulatedReads+'건 → '+data.action+
          ' (회수 제안) / 운영 회수 미확인 / 10단계 복구 버전 '+data.historicalVersion+' (과거 기록)';
      }
      const ok=r.status===expected && (stage!=='1'||data?.step===12) &&
        (stage!=='9'||data?.action==='propose_revocation');
      count++;
      if(ok) matched++;
      row([...head,r.status+(ok?' 일치':' 불일치'),id,time]);
    } catch { row([...head,'확인 실패','—',new Date().toISOString()]); }
  }
  el('counts').textContent='자체 API 응답 '+count+'건 · 기대 일치 '+matched+'건 · 미실행 또는 미확인 '+(checks.length-count)+'건';
}
run.onclick=async()=>{run.disabled=true;try{await measure(true);}finally{run.disabled=false;}};
measure(false);
