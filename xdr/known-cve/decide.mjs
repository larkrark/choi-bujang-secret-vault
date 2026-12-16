const patterns = [
  {
    "name": "원격 조회 구문",
    "condition": "머리글 또는 요청 인자에 완전한 JNDI 원격 조회 표현과 높은 경보 수준이 함께 나타남",
    "basis": "NVD CVE-2021-44228 · 로그에 포함된 외부 입력의 JNDI 조회 위험"
  },
  {
    "name": "취약점 점검 흔적",
    "condition": "점검 도구 흔적이나 취약점 이름, 불완전한 조회 단서만 있으면 알림",
    "basis": "MITRE ATT&CK T1190 · 공개 앱 악용 맥락에서 점검 흔적만으로 악용을 확정하지 않음"
  }
];

export function decide(event) {
  const data=event?.data ?? {};
  const level=Number(event?.rule?.level);
  const fields=[data.url,data.useragent,...Object.values(data.headers ?? {})]
    .filter(v=>typeof v==='string').map(v=>v.slice(0,8192));
  const lookup=fields.some(value=>/\$\{jndi:[a-z][a-z0-9+.-]*:\/\/[^\s{}\/]+[^\s{}]*\}/i.test(value));
  const hint=fields.some(value=>/jndi|cve-2021-44228|lookup-fragment|log4j|scanner/i.test(value))
    || /취약점 점검|점검 도구/.test(event?.rule?.description ?? '');
  const confidence=lookup && level>=10 ? 0.97 : lookup || hint || level>=5 ? 0.65 : 0.1;
  const action=confidence>=0.85?'block':confidence>=0.5?'alert':'record';
  const reason=lookup?patterns[0].name:hint?patterns[1].name:action==='alert'?'이상 경보 · 조회 구문 미확인':'정상 요청 · 일치 없음';
  return {action,confidence,reason};
}
