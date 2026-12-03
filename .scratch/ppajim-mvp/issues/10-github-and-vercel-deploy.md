# 10: GitHub 팀 저장소와 Vercel 배포

**What to build:** 코드가 팀 GitHub 저장소의 `main` 브랜치에 올라가고, Vercel 배포 주소에서 Turso의 같은 데이터가 보인다. README에 실행 방법과 주요 기능이 정리되어 있다.

**Blocked by:** 01 (첫 배포), 최종 배포는 01~09 완료 후

**Status:** ready-for-human

- [ ] 커밋 전에 `.env*` 파일이 포함되지 않았음을 파일 이름으로 확인한다
- [ ] 사람이 GitHub 저장소를 만들고(README 체크 안 함) 원격 저장소로 연결해 push한다
- [ ] 사람이 Vercel에서 Import하고 환경변수 `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`을 직접 입력한다
- [ ] 배포 주소에서 localhost와 같은 데이터가 보이고, 추가·수정·삭제가 된다
- [ ] README: 프로젝트 소개, 주요 기능, 로컬 실행 방법(`.env.local` 변수 이름만), 테스트·초기화 명령어
