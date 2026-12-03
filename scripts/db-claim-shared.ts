// 주인 없는 데이터(프로필 기능 이전에 모두가 함께 쓰던 프로젝트)를 프로필 하나로 옮긴다.
//   npm run db:claim-shared                  → 새 프로필을 만들어 옮기고, 그 프로필 코드를 한 번 알려 준다
//   npm run db:claim-shared -- <프로필 코드>  → 그 프로필로 옮긴다 (다시 실행해도 안전하다)
// 접속 정보는 .env.local에서 읽으며, 값은 출력하지 않는다.
import { createStore } from "../lib/store";
import { createTursoClient } from "../lib/turso";

async function main() {
  const code = process.argv[2];
  const client = createTursoClient();
  try {
    const store = createStore(client);
    await store.prepare();

    const unowned = await store.countUnowned();
    if (unowned === 0) {
      console.log("✅ 옮길 데이터가 없어요. 모든 프로젝트가 이미 프로필에 속해 있어요.");
      return;
    }

    if (code) {
      const profile = await store.findProfileByCode(code);
      if (!profile) {
        console.error("❌ 없는 프로필 코드예요. 코드를 다시 확인해 주세요.");
        process.exitCode = 1;
        return;
      }
      const moved = await store.claimUnowned(profile.id);
      console.log(`✅ 프로젝트 ${moved}개를 그 프로필로 옮겼어요.`);
      return;
    }

    const created = await store.createProfile();
    const moved = await store.claimUnowned(created.profile.id);
    console.log(`✅ 프로젝트 ${moved}개를 새 프로필로 옮겼어요.`);
    console.log("");
    console.log(`   프로필 코드: ${created.code}`);
    console.log("");
    console.log("   이 코드는 다시 볼 수 없어요. 지금 적어 두세요. (빠짐표 첫 화면 → 코드 입력하기)");
  } finally {
    client.close();
  }
}

main().catch((error: unknown) => {
  console.error("❌ 옮기지 못했어요:", error instanceof Error ? error.message : "알 수 없는 오류");
  process.exit(1);
});
