const patterns = [
  {
    "name": "관리자 그룹 변경",
    "condition": "관리자 그룹 추가 또는 재가입에 원격·다수 계정·즉시 실행·재가입 단서가 동반됨",
    "basis": "MITRE ATT&CK T1068 관련 가상 경보의 관리자 그룹 변경 신호"
  },
  {
    "name": "권한 변경 직후 실행",
    "condition": "관리자 전환 직후 명령 실행 또는 새 주소에서 세션 권한 변경",
    "basis": "MITRE ATT&CK T1068 관련 가상 경보의 권한 변경 직후 실행 신호"
  },
  {
    "name": "비정상 관리자 권한 사용",
    "condition": "다른 계정 권한 사용 또는 수업 시간 밖 낯선 주소에서 관리자 명령 실행",
    "basis": "MITRE ATT&CK T1078 관련 가상 경보의 비정상 관리자 권한 사용 신호"
  }
];

export function decide(event) {
  const level=Number(event?.rule?.level);
  const text=String(event?.rule?.description ?? '');
  const group=String(event?.data?.group ?? '').toLowerCase();
  const admin=group ? group==='administrators' : /관리자 그룹/.test(text);
  const command=/관리자 명령|권한 명령/.test(text) && /실행/.test(text);
  const novel=/처음|낯선/.test(text);
  const incomplete=/취소|실패|아닙니다|변경은 없|읽기만/.test(text);
  const matches=[
    admin && /추가|들어가|다시 관리자로/.test(text) &&
      (/원격|곧바로|명령 실행|다시 관리자로/.test(text) || Number(event?.data?.count)>1),
    (command && /방금 관리자|승격 직후/.test(text)) ||
      (novel && /세션.*관리자 권한으로 바뀌/.test(text)),
    command && (/다른 계정의 권한/.test(text) || (novel && /시간 밖|야간/.test(text)))
  ];
  const index=incomplete?-1:matches.indexOf(true);
  const confidence=index>=0 && level>=10 ? 0.95 : index>=0 || level>=5 ? 0.6 : 0.1;
  const action=confidence>=0.85?'block':confidence>=0.5?'alert':'record';
  const reason=index>=0?patterns[index].name:action==='alert'?'권한 변경 의심 · 추가 확인':'일상 활동 · 차단 근거 없음';
  return {action,confidence,reason};
}
