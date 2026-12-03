# 08: 데모 초기화 명령어

**What to build:** 발표 전에 `npm run db:reset` 한 번으로 Turso DB의 프로젝트·업무를 모두 지우고 데모 데이터를 다시 넣을 수 있다.

**Blocked by:** 01

**Status:** ready-for-agent

- [ ] 테스트: 초기화 후 데이터가 데모 데이터와 정확히 같다(사용자가 추가한 데이터는 사라진다)
- [ ] `npm run db:reset`이 `.env.local`의 환경변수로 Turso에 접속한다(값은 출력하지 않는다)
- [ ] 완료 시 "데모 데이터로 초기화했어요" 같은 결과 메시지를 출력한다
