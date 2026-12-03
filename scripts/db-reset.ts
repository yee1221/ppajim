// 발표 전에 Turso DB를 데모 데이터 상태로 되돌린다: npm run db:reset
// 접속 정보는 .env.local에서 읽으며, 값은 출력하지 않는다.
import { createStore } from "../lib/store";
import { createTursoClient } from "../lib/turso";

async function main() {
  const client = createTursoClient();
  await createStore(client).resetToDemo();
  client.close();
  console.log("✅ 데모 데이터로 초기화했어요. 개발 서버가 켜져 있다면 브라우저를 새로고침하세요.");
}

main().catch((error: unknown) => {
  console.error("❌ 초기화하지 못했어요:", error instanceof Error ? error.message : "알 수 없는 오류");
  process.exit(1);
});
