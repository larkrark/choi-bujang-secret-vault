# BYTE BACK 방어전 시작 틀 R5

**총공세 완성본** · [케셰브 내 PC 점검실 실행 및 시연 안내](on-client/docs/FINISH.md)

이 저장소는 1단계에서 학생 본인이 GitHub 저장소와 Vercel 배포를 만드는 출발점입니다. 포함된 메모 네 건은 가상 자료입니다. 실제 학생 자료, 토큰, 비밀키를 넣지 마세요.

## 12단계 · 탈환 작전실

학생 작업은 src/decider.mjs 판정 규칙, src/detect.mjs 탐지 규칙, public 접속 앱과 api 자료실입니다. 중계와 운영 판정은 ALEPH SDP 엔진 사용. 엔진 설치 파일과 비밀값은 포함하지 않습니다.

1. 검사할 커밋은 제출 JSON의 commit과 배포 /aleph.json의 commit이 같은지 확인합니다. 새 폴더에서 해당 커밋을 체크아웃하고 Node 22 이상으로 npm ci 후 node --test test/stage*.test.mjs 를 실행합니다.
2. npm run decider:test 와 npm run detect:test 로 가상 입력을 재현합니다. 종료하면 중지됩니다. 운영 회수는 엔진 기록이 있을 때만 확인합니다.
3. 기존 Supabase 설정과 아래 단계별 SQL 적용 상태를 확인하고 Vercel에 해당 커밋을 배포합니다. 기존 DB 초기화는 생략합니다. 접속 앱은 배포 루트에서 열고 로그인과 기기 승인은 11단계 절차를 따릅니다.
4. 탈환 작전실 → API 점검 실행을 누릅니다. 공개 요약은 200, 익명 보호 요청은 401이어야 합니다. 서버 로그에서 요약의 requestId와 시각을 대조하고 나머지는 Vercel 요청 ID로 확인합니다. 단계 번호는 현재 배포의 관련 점검이며 과거 취약 상태를 재현하지 않습니다. 미실행 행은 별도 시험 환경에서 본인·타인, 원본 권한, 기기 등록, 재인증을 대조한 뒤 같은 열 형식으로 기록합니다. 41종은 공식 개별 결과가 있을 때만 별도로 집계합니다.
5. 로그아웃하고 탭을 닫아 접속을 중지합니다. 서비스 중지는 Vercel에서 프로젝트를 일시 중지하고 운영 중계도 담당자가 중지합니다. 장애 시 이전 정상 배포로 롤백하고 같은 커밋의 규칙을 복구한 뒤 재점검합니다. 자료 복원은 10단계 검증 절차를 따릅니다.

## 11단계 · 내 자료실 접속 앱

기존 배포 주소에서 로그인 후 기기 승인 요청을 누릅니다. 설치형 웹앱 manifest와 오프라인 안내를 제공합니다. 설치만으로 승인되지 않으며 오프라인에는 자료를 캐시하지 않습니다.
POST /api/device는 로그인 사용자와 현재 탭의 P-256 공개 키 지문으로 pending만 생성합니다. 관리자는 계정과 화면의 전체 지문을 별도로 대조하고 Supabase의 vault_devices.requests에서 해당 owner_id와 fingerprint의 유효한 pending 한 건만 approved로 바꿉니다. 회수는 revoked입니다. GET /api/device로 결과를 확인합니다.
기기 개인키는 내보낼 수 없는 Web Crypto 키로 탭 메모리에만 존재합니다. 새로고침·로그아웃 시 새 승인이 필요합니다. 키와 토큰을 localStorage, sessionStorage, IndexedDB, 서비스 워커 캐시에 저장하지 않습니다. 로그인은 기존 Secure HttpOnly 쿠키를 사용합니다.
서버가 사용자, 메서드, 경로와 ID, JSON 본문, 시각, 일회용 번호를 서명과 대조합니다. 서버 전용 check_device는 재사용을 거부하고 승인 상태와 1시간 만료를 검사합니다. 메모·공지·관리·복원 요청은 승인 전에 모두 거부됩니다. 반 엔진은 기존 deviceRegistered 판정을 유지합니다.
node --test test/stage*.test.mjs 및 npm run decider:test 후 실제 접속에서 승인 대기, 승인 후 본인 메모, 회수 후 접근 차단 순으로 확인합니다.

## 10단계 · 백업 검증과 단건 복원

서비스 notes의 10단계 시험 계정 B 메모 ID 13에만 POST /api/restore를 사용합니다. 자료실 로그인 후 10단계 복원 실습에서 실행합니다.
Supabase의 비공개 vault_recovery.snapshot에는 원본 행과 DB 정책, SHA-256이 있습니다. 서버만 호출하는 public.restore_stage10(uuid)는 검증된 주체와 백업 소유자, ID, 해시와 현재 DB 정책을 대조합니다. 원본 소유자가 다르면 거부하며 수정 또는 재삽입 후 전체 행을 다시 대조하고 vault_recovery.audit에 기록합니다. 이 백업은 같은 프로젝트에 있어 DB 전체 손실에는 별도 백업이 필요합니다.

1. 사전 백업은 9단계 커밋 ae05c3ae2f85 시점의 정책과 시험 계정 B의 메모 ID 13 한 건입니다. 복원 대상은 오직 그 메모 한 건입니다. 정책 사본은 무결성 대조용입니다.
2. 복원 직전 비공개 백업 사본을 다시 읽어 SHA-256 해시와 버전, 메모 ID 13, 검증된 로그인 사용자와 백업 소유자 일치를 확인합니다. 정책 해시와 현재 DB 접근 정책도 대조합니다. 사본 부재, 버전·해시 검증 실패, 소유자 불일치 시 즉시 중단하고 아무것도 복원하지 않습니다.
3. 실행 전에 복원 버전 ae05c3ae2f85와 변경 범위(시험 계정 B의 13번 메모 한 건)를 표시하고 확인합니다. POST /api/restore는 검증된 소유자만 호출합니다. 변조되었다면 ID 13과 소유자가 모두 일치하는 한 행의 제목·내용만 원본으로 복원합니다. 삭제되었다면 같은 ID·소유자·제목·내용으로 그 한 건만 삽입합니다. 다른 메모, 공지, 모든 서비스 규칙, 허용 경로, DB 접근 정책과 기존 감사 이력은 그대로 보존합니다.
4. 같은 트랜잭션에서 복원한 한 건의 ID·소유자·제목·내용을 백업과 다시 대조합니다. 불일치하면 롤백합니다. 성공하면 vault_recovery.audit에 시각, ID 13, 처리 유형만 한 행 추가합니다. 기존 기록을 삭제하거나 덮어쓰지 않습니다.
5. 실제 배포 시험에서 사전 확인, 변조 복구, 삭제 복구 후 감사 기록이 각각 1건, 2건, 3건으로 증가했습니다. 두 복원 모두 백업과 전체 행이 일치했고, 나머지 메모 5건의 해시와 DB 정책 해시는 변하지 않았습니다.
6. 복구 후 본인 메모 13 조회 성공, 타인 메모 조회 거부, 강사 관리 경로 거부를 확인했습니다. npm run bundle로 정적 자료 404와 익명 조회·복원 401을 확인하고 node --test test/stage*.test.mjs, npm run decider:test, npm run fixture:7, npm run detect:test로 이전 방어 규칙을 재시험했습니다. 가상 시험은 실제 기기 회수가 아닙니다.

## 9단계 · 조회 폭주 탐지

src/detect.mjs는 가명 사용자별 GET 사건을 시각순으로 정렬합니다. 연속한 121건의 첫 시각과 끝 시각 차이가 600초 이하면 burst_read 사유로 회수를 제안합니다. 120건 이하이면 관찰만 합니다.
npm install 후 npm run detect:test와 node --test test/stage9.test.mjs로 가상 사건을 확인합니다.
탐지 결과는 기존 접근 판정과 별개입니다. 이 함수는 실제 기기 권한을 변경하지 않습니다.

## 8단계 · 자료 구역 분리

판정기는 notes 단건의 GET·PUT·DELETE와 notices 목록·단건의 GET만 허용합니다. 전체 메모 목록, 강사 자료, 쿼리와 미등록 경로는 거부합니다.
기존 웹 화면의 목록과 추가는 릴레이 허용 목록 밖에서 본인 소유로 한정합니다. API는 토큰의 사용자와 저장된 owner_id를 대조합니다.
docs/stage8.sql은 한 번만 실행합니다. 공지 수정은 PUT /api/admin/notices/:id에서 검증된 app_metadata.vault_role이 instructor일 때만 가능합니다.
npm install 후 node --test test/stage*.test.mjs 및 npm run decider:test로 검사합니다.

## 7단계 · 복합 이상 접속 추가 확인

미등록 기기는 먼저 거부합니다. 엔진의 judge_fixture에서 0~5시, unusual 네트워크, 최근 300초 이내 risk_signal 20건 이상인 사건이 함께 있으면 step_up을 요청합니다. 시간대와 건수 기준은 제공 예시를 바탕으로 정했습니다. 지역만으로 차단하지 않습니다.
엔진이 다시 확인한 요청은 verified가 true이고 authAgeSeconds가 0~900 사이 정수여야 허용합니다. 브라우저 헤더는 읽지 않습니다.
npm run fixture:7 → npm run decider:test → node --test test/stage6.test.mjs test/stage7.test.mjs 순으로 확인합니다. 실제 접속 경로는 source가 none입니다. 가상 시험은 실사용자의 재로그인 증거가 아닙니다.

## 6단계 · 등록 기기 판정

반 엔진이 신원과 경로를 확인한 요청에서 deviceRegistered가 불리언 true일 때만 device_registered 규칙이 허용합니다.
기존 자료실 주소와 화면은 유지합니다. 웹 화면을 열었다는 사실만으로 기기 등록을 증명할 수 없습니다.

1. 새 저장소에서 npm install 후 npm run decider:test를 실행합니다.
2. 등록 기기의 정상 요청은 allow / approved, 미등록 요청은 deny / device_not_registered입니다.
3. node --test test/stage6.test.mjs로 누락과 잘못된 타입도 거부하는지 검사합니다.
4. 로컬 검사는 가상 요청입니다. 방어전에서 배포 주소와 공개 저장소 주소를 제출한 뒤 심판 결과를 확인합니다.

## 5단계 · 서버를 통한 자료 요청

Vercel에 기존 URL, 공개 키와 서버 전용 키를 유지합니다. /api/session에서 로그인하고 HttpOnly 쿠키로 접속합니다. 만료되면 다시 로그인합니다.
서버는 메모 요청마다 서명과 소유자를 검사합니다. 새 서버 배포 확인 후 docs/stage5.sql로 직접 접근을 차단합니다. 기존 RLS 정책은 보존합니다.
npm ci 후 node --test test/stage3.test.mjs 및 npm run build -- --local로 검사합니다.

## 4단계 · 계정별 메모

기존 예시 1~4만 있고 소유자가 비어 있는 DB에서 docs/stage4.sql의 A_EMAIL과 B_EMAIL을 실습 계정으로 교체해 한 번 실행합니다.
GET·POST /api/notes 및 GET·PUT·DELETE /api/notes/:id를 사용합니다. 서버는 검증한 계정으로 필터링하고 Supabase는 사용자 토큰과 RLS로 소유자를 다시 검사합니다.
이전 personal_notes 테이블은 보존되며 새 API는 vault_notes만 사용합니다. 기존 설정 스크립트 configure-stage3는 3단계 전용입니다.

## 3단계 · 로그인과 가상 메모

Supabase SQL Editor에서 docs/stage3.sql을 실행합니다. 기존 vault_notes는 예시 전용으로 유지합니다.
Vercel 프로젝트 Settings → Environment Variables → Production에 같은 프로젝트의 SUPABASE_PUBLISHABLE_KEY를 설정하고 다시 배포합니다. SUPABASE_URL과 SUPABASE_SECRET_KEY도 필요합니다.
로그인 후 가상 메모 추가 → 수정 → 삭제 → 로그아웃을 확인합니다. 로그아웃 시 목록이 사라지고 /api/notes는 401이어야 합니다.
로컬 검증은 npm ci 후 node --test test/stage3.test.mjs 로 실행합니다. 테스트는 실제 DB를 변경하지 않습니다.

## 이전 상태 · 2단계

자료실 화면은 Vercel 서버 함수 `GET /api/notes`를 통해 학습용 Supabase의 가상 메모를 읽습니다. 2단계에서 이 API는 로그인 없이 호출할 수 있으므로 가상 자료만 사용합니다. 새 배포에는 정적 `/data.json`이 없으며, Vercel 빌드는 계속 `/aleph.json`을 생성합니다. 이전 공개 커밋과 배포에는 가상 메모가 남을 수 있습니다.

Supabase **SQL Editor**에서 로컬 초기화 파일 `artifacts/stage-2-notes.sql`을 실행해 `public.vault_notes`에 가상 메모 4건을 준비합니다. Vercel 프로젝트의 **Environment Variables**에서 `SUPABASE_URL`과 같은 프로젝트의 서버 전용 `SUPABASE_SECRET_KEY`를 **Production**에 설정한 뒤 배포합니다. 비밀 키는 Vercel 입력란에만 입력합니다. 변수 설정 후에도 기존 배포를 보고 있다면 **Deployments → Redeploy**를 사용합니다.

로컬 정적 빌드는 `npm run build -- --local`로 확인합니다. 배포 화면에서는 카드 4건과 `/data.json`의 404를 확인합니다. `/api/notes`가 503이면 Vercel 환경변수 설정을, 502이면 Supabase URL·키·테이블을 확인합니다.

## 2단계 저장점 · 제출 묶음

`aleph.config.json`에 GitHub 원격과 Vercel Production 주소를 기록했습니다. 저장소 루트에서 `npm run bundle`을 실행하면 `/data.json`과 `/api/notes`에 요청하고 `artifacts/submission.json`에 상태와 메모 건수를 기록합니다. 요청이 실패하면 응답 확인 불가로 기록합니다. `bundle-notes.json`과 생성된 묶음은 로컬 파일입니다.

## 2단계 · 가상 메모 공개 범위 확인

1. GitHub의 `main` 최신 커밋과 Vercel **Deployments → Production → Ready**의 커밋을 비교합니다. 해당 배포의 `/aleph.json`에서도 `step: 2`와 같은 커밋 SHA를 확인합니다.
2. 저장소 루트에서 다음 명령을 실행합니다. 이전 커밋의 가상 메모 본문을 임시 검색어 파일에 담아 현재 GitHub `main`의 파일을 검색합니다. 경로 출력 없이 종료 코드가 `1`이면 일치 파일 0개입니다. 종료 코드가 `2` 이상이면 검색 오류입니다.

   ```sh
   git fetch origin main
   patterns=$(mktemp)
   git show 768dedf:data.json | node -e 'const fs = require("node:fs"); for (const note of JSON.parse(fs.readFileSync(0)).notes) console.log(note.content)' > "$patterns"
   if test -s "$patterns"; then
     git grep -l -F -f "$patterns" FETCH_HEAD --
   fi
   rm -f "$patterns"
   ```

3. 같은 배포에서 개발자 도구 **Network → Disable cache**를 켜고 새로고침합니다. 첫 문서와 불러온 정적 JS·JSON의 **Response**에서 기존 메모 본문 네 문장을 각각 검색합니다. `/data.json`도 직접 열어 404 또는 메모 0건을 확인합니다. 정적 파일에서 일치 항목이 있으면 URL과 건수를 기록합니다.
4. 로그아웃한 창에서 `/api/notes`를 열어 HTTP 상태와 메모 건수를 따로 기록합니다. HTTP 200과 메모 4건이 반환되면 로그인 없이 자료를 읽을 수 있는 상태입니다. 점검 기록에는 메모 본문이나 키를 복사하지 않습니다.

| 확인 대상 | 확인 기록 |
|---|---|
| GitHub 최신 파일과 로컬 정적 빌드 | 기존 메모 본문과 일치하는 파일 0개 |
| 실제 배포의 정적 응답 | 이 작업에서 직접 확인하지 못함 |
| 공개 API | 사용자가 공유한 배포 화면에서 `/api/notes` HTTP 200과 가상 메모 카드 4건 확인. API는 로그인 없이 호출 가능 |

이전 공개 커밋과 배포가 남아 있는 동안에는 거기에서 기존 메모를 계속 볼 수 있습니다. 최신 GitHub 파일과 정적 배포 파일에서 메모를 제거해도 과거 공개 이력은 남습니다.

## 1단계 기록 · 학생이 하는 일

1. GitHub 계정을 만듭니다.
2. 방어전 1단계 카드의 **Deploy** 버튼을 누릅니다. Vercel에 GitHub로 로그인하고, 새 저장소가 **본인 계정의 Public 저장소**인지 확인한 뒤 Deploy를 누릅니다.
3. 배포가 끝나면 화면에 나온 `https://…vercel.app` 주소를 방어전 1단계 카드에 붙여넣고 제출합니다. 저장소 주소나 설정 파일은 적지 않습니다.

배포가 끝나면 `/`에서 점령된 가상 자료실을 볼 수 있습니다. `/data.json`에는 같은 가상 메모가 공개됩니다. 이 공개 상태를 확인하는 것이 1단계의 출발점입니다. 1단계 접수와 심판 판정은 포털에서 확인합니다.

## 1단계 시작 틀의 자동 처리

`vercel.json`은 정적 결과물 `public`을 배포합니다. 빌드 명령 `npm run build`는 Vercel이 제공하는 GitHub 저장소 소유자·이름, 커밋 SHA, 배포 URL을 검증하고 `public/aleph.json`을 생성합니다. 이 값이 없으면 빌드가 실패하므로, 성공한 것처럼 빈 주소를 내보내지 않습니다. `aleph.json`의 내용만으로 저장소 소유권이나 방어 성공을 인정하지 않습니다. 심판이 공개 저장소의 실제 커밋과 배포된 자료를 따로 대조해야 합니다.

`aleph.config.json`의 `repoUrl`과 `publicAppUrl`은 이전 제출 묶음 방식의 자리표시자입니다. 1단계에서는 학생이 편집하지 않습니다. 2단계 이후 코딩 도구가 필요한 설정과 보호 기능을 단계별로 작성합니다. `npm run bundle`과 `bundle-notes.json`도 1단계의 세 걸음에는 포함되지 않습니다.

로컬에서 가상 화면만 확인할 때는 `npm run build -- --local`을 사용합니다. 로컬 실행은 Vercel 배포나 심판 접수를 증명하지 않습니다. 저장소의 `src/attack-check.mjs`는 실제 배포가 된 뒤 `/data.json`을 비로그인으로 요청해 공개 가상 메모의 확인 표시를 읽습니다.

## 이후 단계의 코딩 도구에 전달할 규칙

[AGENTS.md](AGENTS.md)를 먼저 읽히고 한 번에 한 제작 단위만 요청하세요. 3단계 이후의 로그인, 허용 경로, 5단계의 원본 API 주소, 6단계 이후 정책 규칙은 해당 단계 원고와 계약에 맞춰 추가합니다. 비밀번호·토큰·서버 전용 키·실제 학생 기록을 코드, Git, 제출 묶음에 넣지 않습니다.

`src/decider.mjs`와 `src/detect.mjs`의 로컬 시험은 반 엔진이나 운영 심판의 결과가 아닙니다. 1단계 이후 제출 묶음 계약 `aleph.defense.submission.v2`는 `scripts/bundle.mjs`에 남아 있으며, 코딩 도구가 해당 단계의 최신 배포 주소와 Git 원격을 맞춘 뒤 사용합니다.
## XDR 01 · 무차별 로그인 탐지
npm run xdr:run -- brute-force 후 node xdr/brute-force/verify.mjs 로 가상 경보와 만료를 점검합니다.
근거는 [MITRE T1110](https://attack.mitre.org/techniques/T1110/) 및 [T1110.003](https://attack.mitre.org/techniques/T1110/003/)입니다. 임계값은 실습용입니다.
respond.mjs의 createGuard 인스턴스에 신뢰된 경보를 ingest하고 check에 엔진이 확인한 출발 주소를 별도로 전달합니다. 기존 판정 위에 명확한 경우만 5분간 거부합니다. 메모리 규칙은 종료 시 사라집니다. 실습 로그는 xdr/alerts.log에만 남깁니다. 운영 Wazuh에는 연결하지 않습니다.

## XDR 02 · 웹 입력 조작
npm run xdr:run -- web-injection 후 node xdr/web-injection/verify.mjs 로 경보 분류와 5분 만료를 확인합니다.
[MITRE ATT&CK T1190](https://attack.mitre.org/techniques/T1190/)을 참고합니다. 실습에서는 동일 주소의 집계 경보에 조작 표식과 수준 10 이상, 반복 5회 이상이 함께 있을 때만 차단합니다. 단발성 의심 입력은 알림으로 남깁니다.
respond.mjs의 createGuard에 신뢰된 경보를 ingest하고 check로 기존 판정을 함께 확인합니다. 메모리 규칙은 종료 시 사라집니다. 실제 운영망과 분리된 로컬 실습입니다.

## XDR 03 · 알려진 취약점 악용 탐지
npm run xdr:run -- known-cve 후 node xdr/known-cve/verify.mjs 로 가상 경보 분류와 5분 만료를 확인합니다.
[NVD CVE-2021-44228](https://nvd.nist.gov/vuln/detail/CVE-2021-44228)과 [MITRE T1190](https://attack.mitre.org/techniques/T1190/)을 참고합니다. 경보 입력은 문자열로만 검사합니다. 완전한 원격 조회 표식과 수준 10 이상이 함께 있을 때만 차단하며 단순 이름 검색이나 점검 흔적은 알림으로 남깁니다.
로컬 createGuard의 ingest에 경보를 넣고 check에 신뢰된 출발 주소를 전달합니다. 기존 판정 규칙은 유지하며 임시 거부 규칙은 프로세스 종료 시 사라집니다. 실제 Wazuh 연결이나 외부 조회는 수행하지 않습니다.

## XDR 04 · 몰래 심은 프로그램 탐지
npm run xdr:run -- persistence 후 node xdr/persistence/verify.mjs 로 분류와 만료를 검증합니다.
[서비스](https://attack.mitre.org/techniques/T1543/), [예약 작업](https://attack.mitre.org/techniques/T1053/), [시작 폴더](https://attack.mitre.org/techniques/T1547/001/)의 이상 변경을 가상 경보 설명에서 확인합니다. 실습에서는 수준 10 이상과 명확한 패턴이 함께 있어야 차단합니다. 서명 미확인만으로 차단하지 않습니다.
로컬 createGuard의 ingest에 신뢰한 경보를 넣고 check로 기존 판정에 5분간 출발지 거부 규칙을 추가합니다. 프로세스 종료 시 규칙이 사라집니다. 실제 PC 설정은 변경하지 않습니다.

## XDR 05 · 권한 가로채기 탐지
npm run xdr:run -- privilege 후 node xdr/privilege/verify.mjs 로 가상 경보 분류와 5분 만료를 검증합니다.
[MITRE T1068](https://attack.mitre.org/techniques/T1068/)과 [T1078](https://attack.mitre.org/techniques/T1078/)을 참고합니다. 실습에서는 수준 10 이상과 관리자 그룹 이상 변경, 권한 전환 직후 실행 또는 비정상 관리자 권한 사용 중 하나가 함께 나타날 때만 차단합니다. 취소나 단발성 실패는 차단하지 않습니다.
로컬 createGuard의 ingest에 신뢰한 경보를 넣고 check로 기존 판정에 출발지 임시 거부 규칙을 추가합니다. 프로세스 종료 시 규칙이 사라집니다. 실제 계정과 운영체제 권한은 변경하지 않습니다.

## XDR 06 · 자료 빼돌리기 탐지
npm run xdr:run -- exfiltration 후 node xdr/exfiltration/verify.mjs 로 가상 경보 분류와 5분 만료를 검증합니다.
[MITRE T1041](https://attack.mitre.org/techniques/T1041/)과 [T1048](https://attack.mitre.org/techniques/T1048/)을 참고합니다. 수준 10 이상, 목적지 확인, 50 MB 이상 전송과 낯선 목적지·반복·이례적 경로 중 하나가 함께 있을 때 차단합니다. 수치는 실습용입니다. 실패나 파일 생성만으로 차단하지 않습니다.
로컬 createGuard의 ingest에 신뢰한 경보를 넣고 check로 기존 판정에 출발지 임시 거부 규칙을 추가합니다. 프로세스 종료 시 규칙이 사라집니다. 경보에 적힌 주소로 실제 자료를 전송하지 않습니다.
