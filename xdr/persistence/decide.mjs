const patterns = [
  {
    "name": "서비스 변경",
    "condition": "서명 없는 서비스 또는 목록 밖 서비스의 재시작 후 유지",
    "basis": "MITRE ATT&CK T1543 · 서비스 변경 관련 가상 경보"
  },
  {
    "name": "예약 작업",
    "condition": "낯선 작업과 임시 파일 실행 단서가 함께 나타남",
    "basis": "MITRE ATT&CK T1053 · 예약 작업 관련 가상 경보"
  },
  {
    "name": "시작 항목",
    "condition": "목록 밖 프로그램 추가 또는 예약 작업과 같은 임시 파일 사용",
    "basis": "MITRE ATT&CK T1547.001 · 시작 항목 관련 가상 경보"
  }
];

export function decide(event) {
  const level=Number(event?.rule?.level);
  const text=String(event?.rule?.description ?? '');
  const unknown=/처음 보는|낯선|임의 문자열|목록에 없는|미승인/.test(text);
  const temp=/임시 (폴더|파일)/.test(text);
  const matches=[
    /서비스/.test(text) && (/서명 없는|서명이 없|미서명/.test(text) ||
      (unknown && /등록|다시 켜/.test(text))),
    /예약 작업/.test(text) && temp && (unknown || /시작 프로그램/.test(text)),
    /시작 (항목|폴더|프로그램)/.test(text) &&
      ((unknown && /추가|등록/.test(text)) || (temp && /예약 작업/.test(text)))
  ];
  const index=matches.indexOf(true);
  const confidence=index>=0 && level>=10 ? 0.95 : index>=0 || level>=5 ? 0.6 : 0.1;
  const action=confidence>=0.85?'block':confidence>=0.5?'alert':'record';
  const reason=index>=0?patterns[index].name+' · 이상 징후':action==='alert'?'변경 경보 · 추가 확인 필요':'정상 활동 · 차단 근거 없음';
  return {action,confidence,reason};
}
