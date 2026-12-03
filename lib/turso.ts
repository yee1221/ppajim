import { createClient, type Client } from "@libsql/client";

type EnvName = "TURSO_DATABASE_URL" | "TURSO_AUTH_TOKEN";

function readEnv(name: EnvName): string {
  const value = process.env[name];
  if (!value) {
    // 값 자체는 절대 출력하지 않는다. 어떤 변수가 빠졌는지만 알린다.
    throw new Error(
      `환경변수 ${name}가 설정되지 않았어요. ppajim 폴더의 .env.local(로컬) 또는 Vercel 환경변수를 확인해 주세요.`,
    );
  }
  return value;
}

/** 환경변수로 Turso 클라이언트를 만든다. 서버(또는 로컬 스크립트)에서만 사용한다. */
export function createTursoClient(): Client {
  return createClient({
    url: readEnv("TURSO_DATABASE_URL"),
    authToken: readEnv("TURSO_AUTH_TOKEN"),
  });
}
