# 빠짐표

> 빠진 것 없이, 제출 전 마지막 체크 ✓

여러 과제와 프로젝트를 동시에 진행하는 대학생을 위한 **프로젝트별 업무 관리 웹 앱**입니다.
"무엇을 해야 하는지, 어디까지 했는지, 무엇이 남았는지"를 한눈에 보여 줍니다.

바이브코딩 1조 · 유니버설아트디자인학과 모효진 · 이채영 · 임예솔

## 주요 기능

| 기능 | 내용 |
|---|---|
| 공통 내비게이션 | 접이식 사이드바, 상태별 프로젝트 목록, 미완료 프로젝트 바로가기. 모바일에서는 슬라이드 메뉴 제공 |
| 프로젝트 관리 | 프로젝트 추가·조회·수정·삭제 (제목, 설명, 선택 마감일). 완료 프로젝트도 상태별 목록에서 조회·수정 가능 |
| 업무 관리 | 프로젝트별 업무 추가·조회·수정·삭제 (업무명, 설명, 선택 마감일) |
| 진행 상태·긴급도 | 진행 상태 시작 전 / 진행 중 / 완료, 긴급도 일반 / 중요 / 긴급. 체크박스와 드롭다운으로 바로 변경 |
| 업무 목록 | 미완료 긴급 업무 또는 마감일까지 2일 이하인 업무를 모아 표시 |
| 마감 임박 | 마감일이 2일 이내이거나 지난 미완료 프로젝트를 표시 |
| 대시보드 | 전체 프로젝트·완료된 업무·긴급 업무 수, 미완료 긴급 업무 목록, 프로젝트별 진행률 자동 계산 |

- **진행률** = 완료 업무 수 ÷ 전체 업무 수 × 100 (반올림, 업무가 없으면 0%)
- **긴급 업무** = 긴급도가 "긴급"이면서 아직 완료되지 않은 업무
- **프로젝트 상태** = 업무가 없거나 모두 시작 전 → 시작 전, 모두 완료 → 완료, 그 외 → 진행 중
- **업무 정렬** = 미완료 먼저 → 긴급 > 중요 > 일반 → 먼저 추가한 순
- 데이터는 모든 화면 크기와 기기에서 같은 Turso DB를 사용하지만, 현재 로그인과 사용자별 데이터 분리는 없습니다. 배포 주소를 아는 모든 방문자가 같은 데이터를 조회·수정할 수 있습니다 ([ADR-0001](docs/adr/0001-no-login-shared-data.md)).

## 기술 스택

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Turso (libSQL) · Vitest · Vercel

## 로컬에서 실행하기

1. 패키지 설치

   ```bash
   npm install
   ```

2. 이 폴더(`package.json`이 있는 곳)에 `.env.local` 파일을 만들고 Turso 접속 정보를 넣습니다.

   ```
   TURSO_DATABASE_URL=
   TURSO_AUTH_TOKEN=
   ```

   > ⚠️ `.env.local`은 비밀번호와 같습니다. GitHub·채팅방에 올리지 마세요. (`.gitignore`로 커밋에서 제외되어 있습니다.)

3. 개발 서버 실행 후 http://localhost:3000 접속

   ```bash
   npm run dev
   ```

   처음 실행하면 테이블이 자동으로 만들어지고 데모 데이터가 한 번 들어갑니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run check` | 커밋 전 한 번에 점검: .env 파일 검사 + lint + 타입 검사 + 테스트 (GitHub Actions에서도 자동 실행) |
| `npm test` | 테스트 실행 (메모리 DB 사용, 실제 Turso에 접속하지 않음) |
| `npm run e2e` | 브라우저 테스트 (PC·휴대폰 화면, 로컬 임시 DB 사용). 처음 한 번 `npx playwright install chromium` 필요 |
| `npm run build` | 배포용 빌드 |
| `npm run lint` | 코드 검사 |
| `npm run db:reset` | ⚠️ Turso의 모든 데이터를 지우고 데모 데이터로 되돌림 (발표 전 정리용) |

## 배포 (Vercel)

GitHub 저장소를 Vercel에서 Import하고, **Environment Variables**에 `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`을 입력한 뒤 배포합니다. `main` 브랜치에 push하면 자동으로 다시 배포됩니다.

## 폴더 구조

```
app/                 화면 (대시보드, 프로젝트/업무 목록·상세, 안내)과 서버 액션
components/          공통 사이드바, 프로젝트 카드, 모달, 버튼, 배지 등 화면 조각
lib/store.ts         데이터 담당 모듈 — 모든 DB 작업과 계산 규칙 (테스트 대상)
lib/store.test.ts    테스트
lib/demo-data.ts     데모 데이터
scripts/db-reset.ts  데모 초기화 스크립트
GLOSSARY.md          용어집 (프로젝트, 업무, 진행 상태, 긴급도 …)
.scratch/ppajim-mvp/ 명세서(spec.md)와 작업 티켓
```

## 개발 방식

Matt Pocock Skills로 `/grill-with-docs`(요구사항 인터뷰) → `/to-spec`(명세) → `/to-tickets`(작업 분리) → `/implement`(TDD 구현) → `/code-review`(점검) 순서로 개발했습니다.
