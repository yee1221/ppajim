import { expect, test, type Page } from "@playwright/test";

// 브라우저에서 실제로 눌러 보는 핵심 흐름. 로컬 테스트 DB만 사용한다.

/** 시작 화면에서 새 프로필을 만들고 대시보드가 뜰 때까지 기다린다. */
async function startNewProfile(page: Page) {
  await page.goto("/");
  await page.getByRole("button", { name: "새로 시작하기" }).click();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
}

async function createProject(page: Page, title: string) {
  await page.getByRole("button", { name: "+ 새 프로젝트" }).first().click();
  const dialog = page.getByRole("dialog", { name: "새 프로젝트" });
  await dialog.getByLabel("제목").fill(title);
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(dialog).toBeHidden();
}

test("처음 접속하면 시작 화면 → 새로 시작하기 → 빈 대시보드", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toHaveCount(0);

  await startNewProfile(page);
  await expect(page.getByText("아직 프로젝트가 없어요.")).toBeVisible();
  await expect(page.getByText("전체 프로젝트")).toBeVisible();

  // 다시 접속해도 같은 프로필이 열려 있다
  await page.reload();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
});

test("예시 프로젝트를 불러오면 데모 데이터와 숫자 카드가 보인다", async ({ page }) => {
  await startNewProfile(page);
  await page.getByRole("button", { name: "예시 프로젝트 불러오기" }).click();
  await expect(page.getByRole("link", { name: /웹앱 기획서비스/ }).first()).toBeVisible();
  await expect(page.getByText("총 3개")).toBeVisible();
  // 프로젝트가 생기면 버튼은 사라진다
  await expect(page.getByRole("button", { name: "예시 프로젝트 불러오기" })).toHaveCount(0);
});

test("프로젝트 추가 → 업무 추가 → 완료 체크 → 삭제", async ({ page }, testInfo) => {
  const title = `E2E ${testInfo.project.name} ${Date.now()}`;
  await startNewProfile(page);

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

test("다른 기기(브라우저)의 프로필 프로젝트는 보이지 않는다", async ({ browser }, testInfo) => {
  const a = await browser.newContext({ ...testInfo.project.use });
  const b = await browser.newContext({ ...testInfo.project.use });
  try {
    const pageA = await a.newPage();
    const pageB = await b.newPage();
    const title = `A의 프로젝트 ${testInfo.project.name} ${Date.now()}`;

    await startNewProfile(pageA);
    await createProject(pageA, title);
    const href = await pageA.getByRole("link", { name: new RegExp(title) }).getAttribute("href");

    await startNewProfile(pageB);
    await expect(pageB.getByText("아직 프로젝트가 없어요.")).toBeVisible();
    await expect(pageB.getByRole("link", { name: new RegExp(title) })).toHaveCount(0);

    // 주소를 알아도 B는 A의 프로젝트를 볼 수 없다
    await pageB.goto(href!);
    await expect(pageB.getByText("프로젝트를 찾을 수 없어요")).toBeVisible();
  } finally {
    await a.close();
    await b.close();
  }
});

test("프로필 없이 프로젝트 주소로 들어오면 시작 화면으로 간다", async ({ page }) => {
  await page.goto("/projects/1");
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();
});

test("없는 프로젝트 주소는 안내 화면을 보여 준다", async ({ page }) => {
  await startNewProfile(page);
  await page.goto("/projects/99999");
  await expect(page.getByText("프로젝트를 찾을 수 없어요")).toBeVisible();
});

test("화면이 가로로 넘치지 않는다", async ({ page }) => {
  const overflow = async (label: string) => {
    await page.waitForLoadState("networkidle");
    const px = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(px, `${label} 가로 넘침`).toBeLessThanOrEqual(0);
  };

  await page.goto("/");
  await overflow("시작 화면");

  await startNewProfile(page);
  await createProject(page, "아주 긴 프로젝트 제목이 들어가도 화면이 넘치지 않는지 확인합니다");
  await overflow("대시보드");

  await page.getByRole("link", { name: /아주 긴 프로젝트 제목/ }).click();
  await expect(page.getByText("프로젝트 진행률")).toBeVisible();
  await overflow("프로젝트 상세");
});
