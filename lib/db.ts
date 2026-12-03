import { connection } from "next/server";
import { createStore, type Store } from "./store";
import { createTursoClient } from "./turso";

// 서버에서만 사용한다. 접속 정보는 .env.local(로컬) / Vercel 환경변수(배포)에서 읽는다.
let storePromise: Promise<Store> | null = null;

/**
 * 테이블 준비까지 끝난 저장소를 돌려준다. 서버 프로세스당 한 번만 준비한다.
 * connection(): 빌드(프리렌더) 때가 아니라 실제 요청이 왔을 때만 DB에 접속하게 한다.
 */
export async function getStore(): Promise<Store> {
  await connection();
  if (!storePromise) {
    storePromise = (async () => {
      const store = createStore(createTursoClient());
      await store.prepare();
      return store;
    })().catch((error) => {
      storePromise = null; // 실패하면 다음 요청에서 다시 시도한다
      throw error;
    });
  }
  return storePromise;
}
