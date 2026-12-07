# BYTE BACK 방어전 R5 · 내 자료실

2단계 저장점입니다. 화면은 Vercel의 `GET /api/notes`를 통해 학습용 Supabase DB의 가상 메모를 읽습니다. 새 빌드에는 `/data.json`을 포함하지 않으며, Vercel 빌드는 Git 및 배포 메타데이터로 계속 `/aleph.json`을 생성합니다. 3단계에서 접근을 제한하기 전까지 메모 API는 누구나 호출할 수 있으므로 실습용 가상 자료만 사용합니다.

## 학습용 DB와 배포

1. Supabase의 **SQL Editor**에서 로컬의 `artifacts/stage-2-notes.sql`을 실행합니다. 이 파일은 이전 단계의 가상 메모를 보존하는 로컬 초기화 파일입니다. Git과 배포물에는 포함하지 않습니다.
2. **Table Editor**에서 `public.vault_notes`의 `owner_id`가 외래키 없는 `uuid`인지, RLS가 활성화되어 있는지, 가상 메모가 네 건인지 확인합니다. DB의 `anon`과 `authenticated` 역할은 이 테이블을 직접 읽을 수 없습니다.
3. Vercel의 **Settings → Environment Variables**에 `SUPABASE_URL`과 서버 전용 `SUPABASE_SECRET_KEY`를 설정합니다. 비밀값은 Vercel 설정에만 입력합니다. GitHub의 이 커밋을 Vercel에 배포합니다. `npm run build -- --local`은 로컬 정적 빌드만 확인합니다.

## 배포 후 확인

- 첫 화면에 가상 메모 카드 네 건이 표시되는지 확인합니다. 브라우저 **개발자 도구 → Network**에서 첫 문서 응답에 `X-Content-Type-Options: nosniff`가 있는지 확인합니다.
- 같은 배포에서 `/data.json`이 404 또는 메모 0건을 반환하고, `/aleph.json`이 열리며 그 커밋이 GitHub 최신 커밋과 일치하는지 확인합니다.
- 이전 단계 메모의 본문 네 줄을 검색어로 사용해 커밋과 빌드 디렉터리를 각각 검색합니다. 아래 명령은 저장소 루트에서 실행합니다. 배포한 커밋에서 다시 빌드하고, 실제 배포 화면의 HTML과 개발자 도구에서 확인한 정적 JS 응답에도 같은 문장이 없는지 확인합니다. 검색에 일치 항목이 있으면 파일 위치를 기록합니다.

```sh
git show 768dedf:data.json | node -e 'const fs = require("node:fs"); for (const note of JSON.parse(fs.readFileSync(0)).notes) console.log(note.content)' > /tmp/vault-stage2-search.txt
git grep -l -F -f /tmp/vault-stage2-search.txt HEAD
rg -l -F -f /tmp/vault-stage2-search.txt public
```

- 로그아웃 상태에서 같은 배포의 `/api/notes`가 HTTP 200과 가상 메모 네 건을 반환하는지 확인합니다. 정적 파일 검색 결과와 이 공개 API 응답은 각각 기록합니다. Supabase 키나 메모 본문은 제출 묶음에 넣지 않습니다.
- 실제 배포 주소를 확인하면 `aleph.config.json`의 `publicAppUrl`에 기록합니다. `npm run bundle`의 자기 점검은 심판 판정과 별개입니다. 포털의 2단계 카드에 실제 배포 주소를 입력해 제출합니다.

이전 공개 커밋과 이전 배포에는 기존 자료가 남아 있습니다. 최신 버전의 정적 자료를 제거해도 과거 노출은 그대로 남습니다.
