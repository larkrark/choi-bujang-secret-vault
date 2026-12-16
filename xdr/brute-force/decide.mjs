const patterns = [
  {
    "name": "반복 인증 실패",
    "condition": "동일 출발지 집계 실패 15회 이상과 수준 10 이상, 3회 이상은 알림",
    "basis": "MITRE ATT&CK T1110 반복 추측에 따른 실패 집중. 수치 기준은 실습용."
  },
  {
    "name": "다계정 반복 시도",
    "condition": "여러 계정에 동일 비밀번호 반복 또는 다계정 실패 집중과 수준 10 이상",
    "basis": "MITRE ATT&CK T1110.003 여러 계정에 걸친 동일 인증 정보 사용."
  }
];

export function decide(alert) {
  const {rule={},data={}}=alert || {};
  const level=Number(rule?.level);
  const description=String(rule?.description || '');
  const count=Number(data?.count ?? description.match(/실패\D{0,5}(\d+)건/)?.[1] ?? 0);
  const many=/여러 계정|다른 계정|계정\s*\d+개|계정 이름을 바/.test(description) ||
    new Set(String(data?.accounts || '').split(',').filter(Boolean)).size>=5;
  const spray=many && /같은 비밀번호|동일한? 비밀번호/.test(description);
  const failed=/실패|failed|failure/i.test(description);
  const strong=level>=10 && (spray || (failed && count>=15));
  const uncertain=spray || (failed && (count>=3 || level>=5));
  const confidence=strong ? 0.95 : uncertain ? 0.65 : 0.1;
  const action=confidence>=0.85?'block':confidence>=0.5?'alert':'record';
  return {action,confidence,reason:patterns[many?1:0].name+(strong?' · 강한 일치':uncertain?' · 추가 확인':' · 기준 미달')};
}
