import { expect, test, type Page } from "@playwright/test";

// 브라우저에서 실제로 눌러 보는 핵심 흐름. 로컬 테스트 DB만 사용한다.
async function openMenuLink(page: Page, name: string) {
  const menuButton = page.getByRole("button", { name: "메뉴 열기" });
  if (await menuButton.isVisible()) await menuButton.click();
  await page.getByRole("link", { name }).click();
}

/** 시작 화면에서 새 프로필을 만들고, 코드 안내를 닫은 뒤 프로필 코드를 돌려준다. */
async function startNewProfile(page: Page): Promise<string> {
  await page.goto("/");
  await page.getByRole("button", { name: "새로 시작하기" }).click();
  const notice = page.getByRole("dialog", { name: "내 프로필이 만들어졌어요" });
  const code = (await notice.locator("code").textContent())!.trim();
  await notice.getByRole("button", { name: "적어 뒀어요" }).click();
  await expect(notice).toBeHidden();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
  return code;
}

/** 시작 화면에서 프로필 코드로 프로필을 연다. */
async function openProfile(page: Page, code: string) {
  await page.goto("/");
  await page.getByLabel("프로필 코드").fill(code);
  await page.getByRole("button", { name: "열기", exact: true }).click();
}

async function createProject(page: Page, title: string) {
  await page.getByRole("button", { name: "+ 새 프로젝트" }).first().click();
  const dialog = page.getByRole("dialog", { name: "새 프로젝트" });
  await dialog.getByLabel("제목").fill(title);
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(dialog).toBeHidden();
}

/** 한국 날짜로 오늘부터 days일 뒤 (YYYY-MM-DD) */
function seoulDatePlus(days: number): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul" }).format(new Date());
  const [y, m, d] = today.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

test("마감일을 넣으면 D-day 배지가 보이고, 지우면 사라진다", async ({ page }, testInfo) => {
  const title = `마감 있는 프로젝트 ${testInfo.project.name} ${Date.now()}`;
  await startNewProfile(page);
  await page.getByRole("button", { name: "+ 새 프로젝트" }).first().click();
  const dialog = page.getByRole("dialog", { name: "새 프로젝트" });
  await dialog.getByLabel("제목").fill(title);
  await dialog.getByRole("button", { name: "내일" }).click();
  await expect(dialog.locator('input[name="dueDate"]')).toHaveValue(seoulDatePlus(1));
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(dialog).toBeHidden();

  const card = page.getByRole("main").getByRole("link", { name: new RegExp(title) });
  await expect(card).toContainText("D-1");
  await card.click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  // Next.js가 숨겨 둔 이전 화면(대시보드 카드)과 섞이지 않게 상세 제목이 있는 영역에서만 찾는다
  const header = page.locator("section", { has: page.getByRole("heading", { name: title }) });
  const due = header.getByText(/^마감 \d+월 \d+일/);
  await expect(due).toContainText("D-1");

  await page.getByRole("button", { name: "수정" }).click();
  const edit = page.getByRole("dialog", { name: "프로젝트 수정" });
  const hidden = edit.locator('input[name="dueDate"]');
  await expect(hidden).toHaveValue(seoulDatePlus(1));
  // 달력: 다음 달 15일 고르기
  await edit.getByRole("button", { name: /D-1/ }).click();
  await edit.getByRole("button", { name: "다음 달" }).click();
  await edit.getByRole("button", { name: /^\d+월 15일/ }).click();
  await expect(hidden).toHaveValue(/-15$/);
  await edit.getByRole("button", { name: "마감일 없음" }).click();
  await expect(hidden).toHaveValue("");
  await edit.getByRole("button", { name: "저장" }).click();
  await expect(edit).toBeHidden();
  await expect(due).toHaveCount(0);
});

test("대시보드는 날짜 우선: 새로 만든 임박 프로젝트가 여유 있는 긴급 프로젝트보다 위", async ({ page }) => {
  await startNewProfile(page);
  await page.getByRole("button", { name: "예시 프로젝트 불러오기" }).click();
  await expect(page.getByText("총 3개")).toBeVisible();

  // 오늘 마감, 긴급 업무 없음 → 2단계(임박). 예시의 타이포그래피 포스터(여유, 긴급 있음 → 3단계)보다 위
  await page.getByRole("button", { name: "+ 새 프로젝트" }).first().click();
  const dialog = page.getByRole("dialog", { name: "새 프로젝트" });
  await dialog.getByLabel("제목").fill("오늘 마감 과제");
  await dialog.getByRole("button", { name: "오늘" }).click();
  await dialog.getByRole("button", { name: "저장" }).click();
  await expect(dialog).toBeHidden();

  const cards = page.locator("section", { hasText: "프로젝트 목록" }).getByRole("listitem");
  await expect(cards.nth(0)).toContainText("웹앱 기획서비스");
  await expect(cards.nth(1)).toContainText("오늘 마감 과제");
  await expect(cards.nth(1)).toContainText("D-day");
  await expect(cards.nth(2)).toContainText("타이포그래피 포스터");
  await expect(cards.nth(3)).toContainText("공모전 브랜딩");
  // 예시 프로젝트 모두 카드에 마감 날짜가 보인다
  for (const i of [0, 2, 3]) await expect(cards.nth(i)).toContainText(/마감 \d+월 \d+일 \(.\)/);
  await expect(cards.nth(3)).toContainText("D-14");

  // 먼저 할 업무: 임박한 웹앱 기획서비스의 긴급 업무 중 덜 진행된(시작 전) 것이 맨 위
  const priority = page.locator("section", { hasText: "먼저 할 업무" }).getByRole("listitem");
  await expect(priority.nth(0)).toContainText("Vercel 배포");
  await expect(priority.nth(0)).toContainText("D-1");
  await expect(priority.nth(0)).toContainText("웹앱 기획서비스");
  await expect(priority.nth(1)).toContainText("Turso DB 연결");
});

test("처음 접속하면 시작 화면 → 새로 시작하기 → 빈 대시보드", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toHaveCount(0);
  // 프로필이 없으면 쓸 메뉴가 없으니 사이드바도 없다
  await expect(page.getByRole("complementary", { name: "사이드바" })).toHaveCount(0);

  await startNewProfile(page);
  await expect(page.getByRole("complementary", { name: "사이드바" })).toHaveCount(1);
  await expect(page.getByText("아직 프로젝트가 없어요.")).toBeVisible();
  await expect(page.getByRole("main").getByText("전체 프로젝트")).toBeVisible();

  // 다시 접속해도 같은 프로필이 열려 있다
  await page.reload();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
});

test("새로 시작하면 프로필 코드 안내가 한 번만 뜬다", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "새로 시작하기" }).click();
  const notice = page.getByRole("dialog", { name: "내 프로필이 만들어졌어요" });
  await expect(notice.locator("code")).toHaveText(/^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/);
  await expect(notice).toContainText("잃어버리면 되찾을 수 없어요");
  await expect(page).toHaveURL("/");

  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await notice.getByRole("button", { name: "복사" }).click();
  await expect(notice.getByRole("button", { name: "복사했어요" })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  await expect(notice.locator("code")).toHaveText(copied);

  await page.reload();
  await expect(page.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
  await expect(notice).toHaveCount(0);
});

test("다른 기기에서 프로필 코드를 입력하면 같은 프로젝트가 보인다", async ({ browser }, testInfo) => {
  const a = await browser.newContext({ ...testInfo.project.use });
  const b = await browser.newContext({ ...testInfo.project.use });
  try {
    const pageA = await a.newPage();
    const pageB = await b.newPage();
    const title = `함께 볼 프로젝트 ${testInfo.project.name} ${Date.now()}`;
    const code = await startNewProfile(pageA);
    await createProject(pageA, title);

    // 소문자, `-` 없이 입력해도 열린다
    await openProfile(pageB, code.toLowerCase().replaceAll("-", ""));
    await expect(pageB.getByRole("heading", { name: "나의 프로젝트" })).toBeVisible();
    await expect(pageB.getByRole("main").getByRole("link", { name: new RegExp(title) })).toBeVisible();
  } finally {
    await a.close();
    await b.close();
  }
});

test("없는 코드나 빈 칸은 안내만 보여 주고 열지 않는다", async ({ page }) => {
  // Next.js의 화면 전환 안내도 alert 역할이라, 코드 입력 폼 안에서만 찾는다
  const form = page.locator("form", { has: page.getByLabel("프로필 코드") });
  await page.goto("/");
  await page.getByRole("button", { name: "열기", exact: true }).click();
  await expect(form.getByRole("alert")).toHaveText("코드를 입력해 주세요.");

  await openProfile(page, "2222-2222-2222");
  await expect(form.getByRole("alert")).toHaveText("없는 코드예요. 다시 확인해 주세요.");
  await page.reload();
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();
});

test("내 프로필: 닉네임을 저장하면 사이드바에 보이고, 코드를 확인할 수 있다", async ({ page }) => {
  const code = await startNewProfile(page);
  const menuButton = page.getByRole("button", { name: /메뉴 (열기|닫기)/ });
  if (await menuButton.isVisible()) await menuButton.click();
  await page.getByRole("link", { name: "내 프로필" }).click();
  await expect(page.getByRole("heading", { name: "내 프로필", exact: true })).toBeVisible();
  await expect(page.locator("#profile-code")).toHaveText(code);
  await expect(page.getByText("잃어버리면 되찾을 수 없어요")).toBeVisible();

  await page.getByLabel("닉네임").fill("  예솔  ");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByText("저장했어요.")).toBeVisible();
  if (await menuButton.isVisible()) await menuButton.click();
  await expect(page.getByRole("link", { name: "예솔님 · 내 프로필" })).toBeVisible();
  if (await menuButton.isVisible()) await menuButton.click();

  // 비우면 닉네임이 없어진다
  await page.getByLabel("닉네임").fill("");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  if (await menuButton.isVisible()) await menuButton.click();
  await expect(page.getByRole("link", { name: "내 프로필", exact: true })).toBeVisible();
});

test("프로필이 없으면 헤더에 내 프로필 링크가 없고, 프로필 주소는 시작 화면으로 간다", async ({ page }) => {
  await page.goto("/profile");
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();
  await expect(page.getByRole("link", { name: /내 프로필/ })).toHaveCount(0);
});

test("이 기기에서 나가기 → 시작 화면 → 코드로 다시 열면 데이터가 그대로", async ({ page }, testInfo) => {
  const title = `나갔다 올 프로젝트 ${testInfo.project.name} ${Date.now()}`;
  const code = await startNewProfile(page);
  await createProject(page, title);

  await page.goto("/profile");
  await page.getByRole("button", { name: "이 기기에서 나가기" }).click();
  const confirm = page.getByRole("dialog", { name: "이 기기에서 나가기" });
  await expect(confirm).toContainText("프로필 코드를 적어 두셨나요?");
  // 취소하면 아무것도 바뀌지 않는다
  await confirm.getByRole("button", { name: "취소" }).click();
  await expect(page.locator("#profile-code")).toHaveText(code);

  await page.getByRole("button", { name: "이 기기에서 나가기" }).click();
  await confirm.getByRole("button", { name: "나가기" }).click();
  await expect(page.getByRole("button", { name: "새로 시작하기" })).toBeVisible();

  await openProfile(page, code);
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(title) })).toBeVisible();
});

test("다른 프로필로 전환하고, 원래 코드로 돌아오면 원래 데이터가 그대로", async ({ browser, page }, testInfo) => {
  const other = await browser.newContext({ ...testInfo.project.use });
  try {
    const otherPage = await other.newPage();
    const theirTitle = `상대 프로젝트 ${testInfo.project.name} ${Date.now()}`;
    const theirCode = await startNewProfile(otherPage);
    await createProject(otherPage, theirTitle);

    const myTitle = `내 프로젝트 ${testInfo.project.name} ${Date.now()}`;
    const myCode = await startNewProfile(page);
    await createProject(page, myTitle);

    await page.goto("/profile");
    const form = page.locator("form", { has: page.getByLabel("프로필 코드") });

    // 지금 열린 프로필의 코드는 다시 열 필요가 없다
    // 확인 창을 띄우기 전에 코드부터 확인한다
    const confirm = page.getByRole("dialog", { name: "다른 프로필 열기" });
    await form.getByLabel("프로필 코드").fill(myCode);
    await form.getByRole("button", { name: "열기" }).click();
    await expect(form.getByRole("alert")).toHaveText("이미 열려 있는 프로필이에요.");
    await form.getByLabel("프로필 코드").fill("2222-2222-2222");
    await form.getByRole("button", { name: "열기" }).click();
    await expect(form.getByRole("alert")).toHaveText("없는 코드예요. 다시 확인해 주세요.");
    await expect(confirm).toHaveCount(0);

    await form.getByLabel("프로필 코드").fill(theirCode);
    await form.getByRole("button", { name: "열기" }).click();
    await expect(confirm).toContainText("돌아올 수 없어요");
    await confirm.getByRole("button", { name: "열기" }).click();
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("main").getByRole("link", { name: new RegExp(theirTitle) })).toBeVisible();
    await expect(page.getByRole("main").getByRole("link", { name: new RegExp(myTitle) })).toHaveCount(0);

    await page.goto("/profile");
    await form.getByLabel("프로필 코드").fill(myCode);
    await form.getByRole("button", { name: "열기" }).click();
    await confirm.getByRole("button", { name: "열기" }).click();
    await expect(page.getByRole("main").getByRole("link", { name: new RegExp(myTitle) })).toBeVisible();
  } finally {
    await other.close();
  }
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
  await projectDialog.getByRole("button", { name: "내일" }).click();
  await projectDialog.getByRole("button", { name: "저장" }).click();
  await expect(projectDialog).toBeHidden();

  const projectLink = page.getByRole("main").getByRole("link", { name: new RegExp(title) }).last();
  const projectPath = await projectLink.getAttribute("href");
  if (!projectPath) throw new Error("새 프로젝트의 상세 링크가 없어요.");
  await projectLink.click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.getByText("업무를 추가해 보세요.")).toBeVisible();

  await page.getByRole("button", { name: "+ 업무 추가" }).click();
  const taskDialog = page.getByRole("dialog", { name: "업무 추가" });
  await taskDialog.getByLabel("업무명").fill("포스터 출력");
  await taskDialog.getByLabel("긴급도").selectOption("urgent");
  await taskDialog.getByRole("button", { name: "내일" }).click();
  await taskDialog.getByRole("button", { name: "저장" }).click();
  await expect(taskDialog).toBeHidden();
  // Next.js 16은 이전 화면을 숨긴 채 남겨 두므로, 진행률 영역 안에서만 확인한다
  const progress = page.locator("section", { hasText: "프로젝트 진행률" });
  await expect(progress).toContainText("0%");

  await openMenuLink(page, "먼저 할 업무");
  await expect(page.getByRole("heading", { name: "먼저 할 업무" })).toBeVisible();
  const priorityTask = page.getByRole("main").getByRole("link", { name: new RegExp(`포스터 출력.*${title}`) });
  await expect(priorityTask).toBeVisible();
  // 내일 마감인 프로젝트(임박)의 긴급 업무라서 들어온다. 업무 마감도 읽기 쉬운 날짜로 보인다
  await expect(priorityTask).toContainText("D-1");
  await expect(priorityTask).toContainText(/업무 마감 \d+월 \d+일 \(.\)/);

  await openMenuLink(page, "마감 임박");
  await expect(page.getByRole("heading", { name: "마감 임박" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  await page.goto(projectPath);

  // 체크박스는 서버 저장이 끝난 뒤 체크 상태로 바뀐다
  const done = page.getByRole("checkbox", { name: "포스터 출력 완료" });
  await done.click();
  await expect(done).toBeChecked();
  await expect(progress).toContainText("100%");
  await expect(page.getByRole("combobox", { name: "포스터 출력 진행 상태" })).toHaveValue("done");
  // 방금 모두 완료했을 때만 폭죽이 터진다
  const celebration = page.getByRole("status").filter({ hasText: "모든 업무 완료!" });
  await expect(celebration).toBeVisible();

  // 이미 완료된 프로젝트에 다시 들어오면 터지지 않는다
  await page.reload();
  await expect(progress).toContainText("100%");
  await expect(celebration).toHaveCount(0);

  // 체크를 풀었다 다시 하면 다시 터진다
  await done.click();
  await expect(done).not.toBeChecked();
  await done.click();
  await expect(done).toBeChecked();
  await expect(celebration).toBeVisible();

  await page.goto("/");
  const completedProject = page.getByRole("main").getByRole("link", { name: new RegExp(title) });
  await expect(completedProject).toBeVisible();
  await expect(completedProject).toContainText("1 / 1개 완료");
  // 대시보드 카드에서는 폭죽이 터지지 않는다
  await expect(celebration).toHaveCount(0);

  await openMenuLink(page, "완료된 프로젝트");
  await expect(page.getByRole("heading", { name: "완료된 프로젝트" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();
  await page.goto(projectPath);
  await page.getByRole("combobox", { name: "포스터 출력 진행 상태" }).selectOption("todo");
  await openMenuLink(page, "시작 전");
  await expect(page.getByRole("heading", { name: "시작 전 프로젝트" })).toBeVisible();
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(title) }).first()).toBeVisible();

  await page.goto(projectPath);
  await page.getByRole("button", { name: "삭제", exact: true }).click();
  const confirm = page.getByRole("dialog", { name: "프로젝트 삭제" });
  await expect(confirm).toContainText("업무 1개");
  await confirm.getByRole("button", { name: "삭제" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("main").getByRole("link", { name: new RegExp(title) })).toHaveCount(0);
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
    const href = await pageA.getByRole("main").getByRole("link", { name: new RegExp(title) }).getAttribute("href");

    await startNewProfile(pageB);
    await expect(pageB.getByText("아직 프로젝트가 없어요.")).toBeVisible();
    await expect(pageB.getByRole("main").getByRole("link", { name: new RegExp(title) })).toHaveCount(0);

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

test("사이드바 메뉴와 화면 너비별 레이아웃이 동작한다", async ({ page }, testInfo) => {
  test.setTimeout(60_000);
  await startNewProfile(page);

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
  const overflow = async (label: string) => {
    await page.waitForLoadState("networkidle");
    const px = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(px, `${label} 가로 넘침`).toBeLessThanOrEqual(0);
  };

  for (const path of ["/", "/projects/3", "/projects", "/tasks/priority", "/deadlines", "/help"]) {
    await page.goto(path);
    await overflow(path);
  }

  await page.goto("/");
  await overflow("시작 화면");

  await startNewProfile(page);
  for (const path of ["/", "/projects/3", "/projects", "/tasks/priority", "/deadlines", "/help"]) {
    await page.goto(path);
    await overflow(path);
  }
  await page.goto("/");
  await createProject(page, "아주 긴 프로젝트 제목이 들어가도 화면이 넘치지 않는지 확인합니다");
  await overflow("대시보드");

  await page.getByRole("link", { name: /아주 긴 프로젝트 제목/ }).last().click();
  await expect(page.getByText("프로젝트 진행률")).toBeVisible();
  await overflow("프로젝트 상세");

  await page.goto("/profile");
  await page.getByLabel("닉네임").fill("스무 글자를 꽉 채운 아주 긴 닉네임이에");
  await page.getByRole("button", { name: "저장", exact: true }).click();
  await expect(page.getByText("저장했어요.")).toBeVisible();
  await overflow("내 프로필");
});

test("데스크톱에서 사이드바를 접으면 좁아지고, 본문이 가려지지 않는다", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop", "접기 버튼은 데스크톱에만 있다");
  await startNewProfile(page);
  const sidebar = page.getByRole("complementary", { name: "사이드바" });
  const heading = page.getByRole("heading", { name: "나의 프로젝트" });

  await page.getByRole("button", { name: "사이드바 접기" }).click();
  await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeLessThan(100);
  const sidebarRight = (await sidebar.boundingBox())!;
  await expect.poll(async () => (await heading.boundingBox())!.x).toBeGreaterThanOrEqual(sidebarRight.x + sidebarRight.width);

  await page.getByRole("button", { name: "사이드바 펼치기" }).click();
  await expect.poll(async () => (await sidebar.boundingBox())!.width).toBeGreaterThan(200);
});
