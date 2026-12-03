import { expect, test } from "@playwright/test";

// 브라우저에서 실제로 눌러 보는 핵심 흐름. 로컬 테스트 DB만 사용한다.

test("대시보드에 데모 데이터와 숫자 카드가 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
  await expect(page.getByRole("link", { name: /웹앱 기획서비스/ }).first()).toBeVisible();
  await expect(page.getByText("전체 프로젝트")).toBeVisible();
});

test("프로젝트 추가 → 업무 추가 → 완료 체크 → 삭제", async ({ page }, testInfo) => {
  const title = `E2E ${testInfo.project.name} ${Date.now()}`;
  await page.goto("/");

  // 빈 제목은 거부되고 모달은 열려 있다
  await page.getByRole("button", { name: "+ 새 프로젝트" }).first().click();
  const projectDialog = page.getByRole("dialog", { name: "새 프로젝트" });
  await projectDialog.getByRole("button", { name: "저장" }).click();
  await expect(projectDialog.getByRole("alert")).toHaveText("제목을 입력해 주세요.");

  await projectDialog.getByLabel("제목").fill(title);
  await projectDialog.getByRole("button", { name: "저장" }).click();
  await expect(projectDialog).toBeHidden();

  await page.getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("업무를 추가해 보세요.")).toBeVisible();

  await page.getByRole("button", { name: "+ 업무 추가" }).click();
  const taskDialog = page.getByRole("dialog", { name: "업무 추가" });
  await taskDialog.getByLabel("업무명").fill("포스터 출력");
  await taskDialog.getByLabel("긴급도").selectOption("urgent");
  await taskDialog.getByRole("button", { name: "저장" }).click();
  await expect(taskDialog).toBeHidden();
  // Next.js 16은 이전 화면을 숨긴 채 남겨 두므로, 진행률 영역 안에서만 확인한다
  const progress = page.locator("section", { hasText: "프로젝트 진행률" });
  await expect(progress).toContainText("0%");

  // 체크박스는 서버 저장이 끝난 뒤 체크 상태로 바뀐다
  const done = page.getByRole("checkbox", { name: "포스터 출력 완료" });
  await done.click();
  await expect(done).toBeChecked();
  await expect(progress).toContainText("100%");
  await expect(page.getByRole("combobox", { name: "포스터 출력 진행 상태" })).toHaveValue("done");

  await page.getByRole("button", { name: "삭제", exact: true }).click();
  const confirm = page.getByRole("dialog", { name: "프로젝트 삭제" });
  await expect(confirm).toContainText("업무 1개");
  await confirm.getByRole("button", { name: "삭제" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
});

test("없는 프로젝트 주소는 안내 화면을 보여 준다", async ({ page }) => {
  await page.goto("/projects/99999");
  await expect(page.getByText("프로젝트를 찾을 수 없어요")).toBeVisible();
});

test("화면이 가로로 넘치지 않는다", async ({ page }) => {
  for (const path of ["/", "/projects/3"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} 가로 넘침`).toBeLessThanOrEqual(0);
  }
});
