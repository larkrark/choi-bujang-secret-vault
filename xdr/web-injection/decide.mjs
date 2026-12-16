const patterns = [
  {
    "name": "SQL 구문 연결",
    "condition": "SQL 구문 연결 또는 데이터베이스 조회 연결 · 수준 10 이상이고 동일 출발지에서 5회 이상이면 차단",
    "basis": "MITRE ATT&CK T1190 공개 앱의 비정상 입력 탐지 맥락. SQL 구문 연결 표기는 수업용 경보 기준."
  },
  {
    "name": "스크립트 삽입",
    "condition": "스크립트 태그나 삽입 표식 · 수준 10 이상이고 동일 출발지에서 5회 이상이면 차단",
    "basis": "MITRE ATT&CK T1190 공개 앱의 비정상 입력 탐지 맥락. 스크립트 삽입 표기는 수업용 경보 기준."
  },
  {
    "name": "반복 경로 이탈",
    "condition": "상위 디렉터리 이동 반복 · 수준 10 이상이고 동일 출발지에서 5회 이상이면 차단",
    "basis": "MITRE ATT&CK T1190 공개 앱의 비정상 입력 탐지 맥락. 반복 경로 이탈 표기는 수업용 경보 기준."
  },
  {
    "name": "명령 구분자",
    "condition": "명령 구분자 표기 · 수준 10 이상이고 동일 출발지에서 5회 이상이면 차단",
    "basis": "MITRE ATT&CK T1190 공개 앱의 비정상 입력 탐지 맥락. 명령 구분자 표기는 수업용 경보 기준."
  }
];
export function decide(event) {
  const level=Number(event?.rule?.level);
  const count=Number(event?.data?.count);
  const description=String(event?.rule?.description ?? '');
  const url=String(event?.data?.url ?? '').slice(0,4096);
  const signals=[
    /SQL (구문|표식)|데이터베이스 조회를 이어/i.test(description) || /doc-sql-|\bunion\s+select\b/i.test(url),
    /스크립트 (삽입|표식)/.test(description) || /doc-(script|mixed)-marker|<script\b/i.test(url),
    /경로 이탈|여러 단계 거슬러/.test(description) || /doc-up-repeat|(?:\.\.\/){2,}/i.test(url),
    /명령 구분자/.test(description) || /doc-cmd-separator/i.test(url)
  ];
  const index=signals.indexOf(true);
  const repeated=index>=0 && level>=10 && Number.isSafeInteger(count) && count>=5;
  const confidence=repeated?0.95:index>=0 || level>=5?0.6:0.1;
  const reason=index>=0?patterns[index].name+(repeated?' · 반복 확인':' · 추가 확인'):
    level>=5?'입력 이상 · 반복 근거 부족':'정상 조회 · 조작 신호 없음';
  return {action:confidence>=0.85?'block':confidence>=0.5?'alert':'record',confidence,reason};
}
