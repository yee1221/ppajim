import { createClient } from "@libsql/client";
import { connection } from "next/server";
import { createStore, type Store } from "./store";

// 서버에서만 사용한다. 접속 정보는 .env.local(로컬) / Vercel 환경변수(배포)에서 읽는다.
let storePromise: Promise<Store> | null = null;

function readEnv(name: "TURSO_DATABASE_URL" | "TURSO_AUTH_TOKEN"): string {
  const value = process.env[name];
  if (!value) {
    // 값 자체는 절대 출력하지 않는다. 어떤 변수가 빠졌는지만 알린다.
    throw new Error(
      `환경변수 ${name}가 설정되지 않았어요. ppajim 폴더의 .env.local(로컬) 또는 Vercel 환경변수를 확인해 주세요.`,
    );
  }
  return value;
}

/**
 * 테이블 준비까지 끝난 저장소를 돌려준다. 서버 프로세스당 한 번만 준비한다.
 * connection(): 빌드(프리렌더) 때가 아니라 실제 요청이 왔을 때만 DB에 접속하게 한다.
 */
export async function getStore(): Promise<Store> {
  await connection();
  if (!storePromise) {
    storePromise = (async () => {
      const store = createStore(
        createClient({
          url: readEnv("TURSO_DATABASE_URL"),
          authToken: readEnv("TURSO_AUTH_TOKEN"),
        }),
      );
      await store.prepare();
      return store;
    })().catch((error) => {
      storePromise = null; // 실패하면 다음 요청에서 다시 시도한다
      throw error;
    });
  }
  return storePromise;
}
