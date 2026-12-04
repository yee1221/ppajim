import { expect, test, type Page } from "@playwright/test";

// 브라우저에서 실제로 눌러 보는 핵심 흐름. 로컬 테스트 DB만 사용한다.
function dateOffset(days: number): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function openMenuLink(page: Page, name: string) {
  const menuButton = page.getByRole("button", { name: "메뉴 열기" });
  if (await menuButton.isVisible()) await menuButton.click();
  await page.getByRole("link", { name }).click();
}

test("대시보드에 데모 데이터와 숫자 카드가 보인다", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
  await expect(page.getByRole("link", { name: /웹앱 기획서비스/ }).first()).toBeVisible();
  await expect(page.getByText("전체 프로젝트").last()).toBeVisible();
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
  const dueDate = dateOffset(1);
  await projectDialog.locator('input[name="dueDate"]').fill(dueDate);
  await projectDialog.getByRole("button", { name: "저장" }).click();
  await expect(projectDialog).toBeHidden();

  const projectLink = page.getByRole("link", { name: new RegExp(title) }).last();
  const projectPath = await projectLink.getAttribute("href");
  if (!projectPath) throw new Error("새 프로젝트의 상세 링크가 없어요.");
  await projectLink.click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("업무를 추가해 보세요.")).toBeVisible();

  await page.getByRole("button", { name: "+ 업무 추가" }).click();
  const taskDialog = page.getByRole("dialog", { name: "업무 추가" });
  await taskDialog.getByLabel("업무명").fill("포스터 출력");
  await taskDialog.getByLabel("긴급도").selectOption("urgent");
  await taskDialog.locator('input[name="dueDate"]').fill(dueDate);
  await taskDialog.getByRole("button", { name: "저장" }).click();
  await expect(taskDialog).toBeHidden();
  // Next.js 16은 이전 화면을 숨긴 채 남겨 두므로, 진행률 영역 안에서만 확인한다
  const progress = page.locator("section", { hasText: "프로젝트 진행률" });
  await expect(progress).toContainText("0%");

  await openMenuLink(page, "먼저 할 업무");
  await expect(page.getByRole("heading", { name: "먼저 할 업무" })).toBeVisible();
  const priorityTask = page.getByRole("link", { name: new RegExp(`포스터 출력 ${title}`) });
  await expect(priorityTask).toBeVisible();
  await expect(priorityTask).toContainText(`마감 ${dueDate}`);

  await openMenuLink(page, "마감 임박");
  await expect(page.getByRole("heading", { name: "마감 임박" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  await page.goto(projectPath);

  // 체크박스는 서버 저장이 끝난 뒤 체크 상태로 바뀐다
  const done = page.getByRole("checkbox", { name: "포스터 출력 완료" });
  await done.click();
  await expect(done).toBeChecked();
  await expect(progress).toContainText("100%");
  await expect(page.getByRole("combobox", { name: "포스터 출력 진행 상태" })).toHaveValue("done");

  await openMenuLink(page, "완료된 프로젝트");
  await expect(page.getByRole("heading", { name: "완료된 프로젝트" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  await page.goto(projectPath);
  await page.getByRole("combobox", { name: "포스터 출력 진행 상태" }).selectOption("todo");
  await openMenuLink(page, "시작 전");
  await expect(page.getByRole("heading", { name: "시작 전 프로젝트" })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();

  await page.goto(projectPath);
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

test("사이드바 메뉴와 화면 너비별 레이아웃이 동작한다", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await page.goto("/");

  if (testInfo.project.name === "mobile") {
    await page.getByRole("button", { name: "메뉴 열기" }).click();
    await expect(page.getByRole("button", { name: "메뉴 바깥을 눌러 닫기" })).toBeVisible();
    await page.getByRole("link", { name: "전체 프로젝트" }).click();
    await expect(page.getByRole("heading", { name: "전체 프로젝트" })).toBeVisible();
    await expect(page.getByRole("button", { name: "메뉴 바깥을 눌러 닫기" })).toHaveCount(0);
  } else {
    await page.getByRole("button", { name: "사이드바 접기" }).click();
    await expect(page.getByRole("button", { name: "사이드바 펼치기" })).toBeVisible();
    await page.getByRole("link", { name: "전체 프로젝트" }).click();
    await expect(page.getByRole("heading", { name: "전체 프로젝트" })).toBeVisible();
  }

  for (const width of [320, 375, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", "/projects/3", "/projects", "/tasks/priority", "/deadlines", "/help"]) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} · ${width}px 화면 가로 넘침`).toBeLessThanOrEqual(0);
    }
  }
});

test("화면이 가로로 넘치지 않는다", async ({ page }) => {
  for (const path of ["/", "/projects/3", "/projects", "/tasks/priority", "/deadlines", "/help"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${path} 가로 넘침`).toBeLessThanOrEqual(0);
  }
});
