# 빠짐표

> 빠진 것 없이, 제출 전 마지막 체크 ✓

여러 과제와 프로젝트를 동시에 진행하는 대학생을 위한 **프로젝트별 업무 관리 웹 앱**입니다.
"무엇을 해야 하는지, 어디까지 했는지, 무엇이 남았는지"를 한눈에 보여 줍니다.

바이브코딩 1조 · 유니버설아트디자인학과 모효진 · 이채영 · 임예솔

## 주요 기능

| 기능 | 내용 |
|---|---|
| 프로젝트 관리 | 프로젝트 추가·조회·수정·삭제 (제목, 설명). 삭제 시 안의 업무도 함께 삭제 |
| 업무 관리 | 프로젝트별 업무 추가·조회·수정·삭제 (업무명, 설명) |
| 진행 상태·긴급도 | 진행 상태 시작 전 / 진행 중 / 완료, 긴급도 일반 / 중요 / 긴급. 체크박스와 드롭다운으로 바로 변경 |
| 대시보드 | 전체 프로젝트·완료된 업무·긴급 업무 수, 미완료 긴급 업무 목록, 프로젝트별 진행률 자동 계산 |

- **진행률** = 완료 업무 수 ÷ 전체 업무 수 × 100 (반올림, 업무가 없으면 0%)
- **긴급 업무** = 긴급도가 "긴급"이면서 아직 완료되지 않은 업무
- **업무 정렬** = 미완료 먼저 → 긴급 > 중요 > 일반 → 먼저 추가한 순
- 로그인 대신 **프로필 코드**로 각자의 데이터를 나눕니다. 다른 기기에서도 코드를 입력하면 같은 데이터를 불러올 수 있어요 ([ADR-0002](docs/adr/0002-profile-code-instead-of-login.md))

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

   처음 실행하면 테이블이 자동으로 만들어집니다. 첫 화면에서 **새로 시작하기**를 누르면 내 프로필이 생기고, 빈 대시보드의 **예시 프로젝트 불러오기**로 데모 데이터를 넣을 수 있습니다.

## 명령어

| 명령어 | 설명 |
|---|---|
| `npm run dev` | 개발 서버 실행 |
| `npm run check` | 커밋 전 한 번에 점검: .env 파일 검사 + lint + 타입 검사 + 테스트 (GitHub Actions에서도 자동 실행) |
| `npm test` | 테스트 실행 (메모리 DB 사용, 실제 Turso에 접속하지 않음) |
| `npm run e2e` | 브라우저 테스트 (PC·휴대폰 화면, 로컬 임시 DB 사용). 처음 한 번 `npx playwright install chromium` 필요 |
| `npm run build` | 배포용 빌드 |
| `npm run lint` | 코드 검사 |
| `npm run db:reset -- <프로필 코드>` | ⚠️ 그 프로필의 데이터만 지우고 데모 데이터로 되돌림 (발표 전 정리용). 다른 프로필은 그대로 |
| `npm run db:claim-shared [-- <프로필 코드>]` | 프로필 기능 이전에 모두가 함께 쓰던 프로젝트(주인 없는 데이터)를 프로필 하나로 옮김. 코드를 주지 않으면 새 프로필을 만들고 그 코드를 한 번 알려 줌. 다시 실행해도 안전 |

## 배포 (Vercel)

GitHub 저장소를 Vercel에서 Import하고, **Environment Variables**에 `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`을 입력한 뒤 배포합니다. `main` 브랜치에 push하면 자동으로 다시 배포됩니다.

## 폴더 구조

```
app/                 화면 (시작·대시보드 /, 프로젝트 상세 /projects/[id], 내 프로필 /profile)과 서버 액션
components/          모달, 버튼, 배지, 진행률 막대 등 화면 조각
lib/store.ts         데이터 담당 모듈 — 모든 DB 작업과 계산 규칙 (테스트 대상)
lib/store.test.ts    테스트
lib/demo-data.ts     데모 데이터
lib/profile-code.ts  프로필 코드 만들기·입력 정리
lib/profile-session.ts  이 기기에서 열린 프로필(쿠키)
scripts/db-reset.ts  데모 초기화 스크립트 (프로필 하나)
scripts/db-claim-shared.ts  주인 없는 데이터 옮기기 스크립트
GLOSSARY.md          용어집 (프로젝트, 업무, 진행 상태, 긴급도, 프로필 …)
.scratch/             기능별 명세서(spec.md)와 작업 티켓 (ppajim-mvp, profile-code)
```

## 개발 방식

Matt Pocock Skills로 `/grill-with-docs`(요구사항 인터뷰) → `/to-spec`(명세) → `/to-tickets`(작업 분리) → `/implement`(TDD 구현) → `/code-review`(점검) 순서로 개발했습니다.
