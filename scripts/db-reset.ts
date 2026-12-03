// 프로필 하나를 데모 데이터 상태로 되돌린다: npm run db:reset -- <프로필 코드>
// 다른 프로필은 건드리지 않는다. 접속 정보는 .env.local에서 읽으며, 값은 출력하지 않는다.
import { createStore } from "../lib/store";
import { createTursoClient } from "../lib/turso";

async function main() {
  const code = process.argv[2];
  if (!code) {
    console.error("사용법: npm run db:reset -- <프로필 코드>   (예: npm run db:reset -- K7QM-2XPA-9RTF)");
    process.exit(1);
  }

  const client = createTursoClient();
  try {
    const store = createStore(client);
    await store.prepare();
    const profile = await store.findProfileByCode(code);
    if (!profile) {
      console.error("❌ 없는 프로필 코드예요. 코드를 다시 확인해 주세요.");
      process.exitCode = 1;
      return;
    }
    await store.forProfile(profile.id).resetToDemo();
    console.log("✅ 이 프로필을 데모 데이터로 초기화했어요. 브라우저를 새로고침하세요.");
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error("❌ 초기화하지 못했어요:", error instanceof Error ? error.message : "알 수 없는 오류");
  process.exit(1);
});
