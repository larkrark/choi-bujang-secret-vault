const patterns = [
  {
    "name": "낯선 목적지로 대량 전송",
    "condition": "처음 보는 목적지 또는 외부로 대량 복사",
    "basis": "MITRE ATT&CK T1041 참고 · 낯선 목적지로 대량 전송은 실습용 위험 신호이며 통신 유형은 별도 확인"
  },
  {
    "name": "반복 전송",
    "condition": "같은 목적지로 반복하거나 명령 통로에서 대량 전송",
    "basis": "MITRE ATT&CK T1041 참고 · 반복 전송은 실습용 위험 신호이며 통신 유형은 별도 확인"
  },
  {
    "name": "이례적 전송 경로",
    "condition": "평소 쓰지 않던 포트 또는 업무 시간 밖 압축 파일 전송",
    "basis": "MITRE ATT&CK T1048 참고 · 이례적 전송 경로은 실습용 위험 신호이며 통신 유형은 별도 확인"
  }
];
const minimumBytes=50000000;

export function decide(event) {
  const level=Number(event?.rule?.level);
  const text=String(event?.rule?.description ?? '');
  const data=event?.data ?? {};
  const bytes=Number(data.bytes);
  const sent=Boolean(data.dstip) && Number.isSafeInteger(bytes) && bytes>0 &&
    !/실패|전송.{0,6}없|취소/.test(text);
  const matches=[
    /처음 보|낯선|외부 주소|평소와 다른/.test(text),
    Number(data.count)>=5 || /명령 통로|반복 전송/.test(text),
    /쓰지 않던 포트|이례적 포트/.test(text) || (/시간 밖/.test(text) && /압축/.test(text))
  ];
  const index=matches.lastIndexOf(true);
  const strong=sent && level>=10 && bytes>=minimumBytes && index>=0;
  const confidence=strong ? 0.96 : level>=5 || (sent && bytes>=minimumBytes) ? 0.65 : 0.1;
  const action=confidence>=0.85?'block':confidence>=0.5?'alert':'record';
  const reason=strong?patterns[index].name:action==='alert'?'전송 이상 · 대량 반출 근거 부족':'일상 활동 · 차단 근거 없음';
  return {action,confidence,reason};
}
