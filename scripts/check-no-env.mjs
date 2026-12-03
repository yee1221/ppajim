// git에 올라간 파일 중 .env 계열 비밀 파일이 있으면 실패한다 (파일 이름만 검사, 내용은 읽지 않음).
// .env.example 처럼 값이 없는 예시 파일은 허용한다.
import { execFileSync } from "node:child_process";

const tracked = execFileSync("git", ["ls-files"], { encoding: "utf8" }).split("\n");
const leaked = tracked.filter((path) => /(^|\/)\.env($|\.)/.test(path) && !path.endsWith(".env.example"));

if (leaked.length > 0) {
  console.error("❌ 비밀 파일이 git에 포함되어 있어요. 커밋에서 빼고 토큰을 새로 발급하세요:");
  for (const path of leaked) console.error(`   - ${path}`);
  process.exit(1);
}
console.log("✅ git에 .env 파일이 없어요.");
