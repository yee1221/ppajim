import { defineConfig, devices } from "@playwright/test";

// 브라우저 테스트는 실제 Turso가 아니라 매번 새로 만드는 로컬 SQLite 파일에서 돈다.
const PORT = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `rm -rf .e2e && mkdir -p .e2e && npm run build && npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    timeout: 180_000,
    reuseExistingServer: false,
    env: { TURSO_DATABASE_URL: "file:.e2e/test.db", TURSO_AUTH_TOKEN: "" },
  },
});
