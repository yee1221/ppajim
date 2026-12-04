import { createClient } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { createStore, type Store } from "./store";

let store: Store;

function dateOffset(days: number): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

beforeEach(() => {
  store = createStore(createClient({ url: ":memory:" }));
});

describe("스키마 준비", () => {
  it("처음 준비하면 데모 프로젝트가 들어 있다", async () => {
    await store.prepare();
    const projects = await store.listProjects();
    expect(projects.length).toBeGreaterThanOrEqual(2);
    expect(projects.length).toBeLessThanOrEqual(3);
  });
});

describe("스키마 준비 - 반복", () => {
  it("두 번 준비해도 데모 데이터가 중복되지 않는다", async () => {
    await store.prepare();
    const first = await store.listProjects();
    await store.prepare();
    const second = await store.listProjects();
    expect(second).toEqual(first);
  });
});

describe("마감일 스키마 호환성", () => {
  it("마감일 열이 없는 기존 테이블을 데이터 보존 상태로 확장한다", async () => {
    const client = createClient({ url: ":memory:" });
    await client.batch(
      [
        `CREATE TABLE projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        )`,
        `CREATE TABLE tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'todo',
          urgency TEXT NOT NULL DEFAULT 'normal',
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        )`,
        "INSERT INTO projects (title) VALUES ('기존 프로젝트')",
      ],
      "write",
    );
    const legacyStore = createStore(client);

    await legacyStore.prepare();

    expect(await legacyStore.listProjects()).toMatchObject([{ title: "기존 프로젝트", dueDate: null }]);
  });
});

describe("프로젝트 목록 정렬", () => {
  it("같은 시각에 만든 데모 프로젝트는 데모 목록 순서대로 보인다", async () => {
    await store.prepare();
    const titles = (await store.listProjects()).map((p) => p.title);
    expect(titles).toEqual(["웹앱 기획서비스", "타이포그래피 포스터", "공모전 브랜딩"]);
  });
});

describe("프로젝트 만들기", () => {
  beforeEach(async () => {
    await store.prepare();
  });

  it("만든 프로젝트가 목록 맨 위에 보인다", async () => {
    await store.createProject({ title: "졸업 전시", description: "포트폴리오 정리" });
    const [first] = await store.listProjects();
    expect(first.title).toBe("졸업 전시");
    expect(first.description).toBe("포트폴리오 정리");
  });

  it("제목과 설명의 앞뒤 공백을 없앤다", async () => {
    const project = await store.createProject({ title: "  졸업 전시  ", description: "  설명  " });
    expect(project.title).toBe("졸업 전시");
    expect(project.description).toBe("설명");
    expect(project.dueDate).toBeNull();
  });

  it("마감일을 저장·수정하고 잘못된 날짜는 거부한다", async () => {
    const project = await store.createProject({ title: "졸업 전시", description: "", dueDate: dateOffset(2) });
    expect(project.dueDate).toBe(dateOffset(2));
    await store.updateProject(project.id, { title: project.title, description: "", dueDate: null });
    expect((await store.getProject(project.id))?.dueDate).toBeNull();
    await expect(
      store.createProject({ title: "잘못된 날짜", description: "", dueDate: "2026-02-31" }),
    ).rejects.toThrow("마감일 형식");
  });

  it("빈 제목이나 공백뿐인 제목은 거부한다", async () => {
    await expect(store.createProject({ title: "", description: "" })).rejects.toThrow("제목을 입력해 주세요");
    await expect(store.createProject({ title: "   ", description: "" })).rejects.toThrow("제목을 입력해 주세요");
  });

  it("제목 50자, 설명 300자까지 허용하고 넘으면 거부한다", async () => {
    await expect(
      store.createProject({ title: "가".repeat(50), description: "나".repeat(300) }),
    ).resolves.toBeTruthy();
    await expect(store.createProject({ title: "가".repeat(51), description: "" })).rejects.toThrow("50자");
    await expect(store.createProject({ title: "제목", description: "나".repeat(301) })).rejects.toThrow("300자");
  });

  it("거부된 프로젝트는 저장되지 않는다", async () => {
    const before = await store.listProjects();
    await store.createProject({ title: "", description: "" }).catch(() => {});
    expect(await store.listProjects()).toHaveLength(before.length);
  });
});

describe("프로젝트 상세 조회", () => {
  let projectId: number;

  beforeEach(async () => {
    await store.prepare();
    projectId = (await store.createProject({ title: "졸업 전시", description: "" })).id;
  });

  async function addTask(title: string, status: "todo" | "in_progress" | "done", urgency: "normal" | "important" | "urgent" = "normal") {
    return store.createTask(projectId, { title, description: "", status, urgency });
  }

  it("없는 id는 null을 돌려준다", async () => {
    expect(await store.getProject(99999)).toBeNull();
  });

  it("제목, 설명과 그 프로젝트의 업무만 함께 온다", async () => {
    await addTask("포스터", "todo");
    const detail = await store.getProject(projectId);
    expect(detail?.title).toBe("졸업 전시");
    expect(detail?.tasks.map((t) => t.title)).toEqual(["포스터"]);
  });

  it("업무가 없으면 진행률 0%, 프로젝트 상태 시작 전", async () => {
    const detail = await store.getProject(projectId);
    expect(detail?.progress).toBe(0);
    expect(detail?.status).toBe("todo");
  });

  it("3개 중 1개 완료면 진행률 33%, 진행 중은 완료로 세지 않는다", async () => {
    await addTask("A", "done");
    await addTask("B", "in_progress");
    await addTask("C", "todo");
    const detail = await store.getProject(projectId);
    expect(detail?.progress).toBe(33);
    expect(detail?.doneCount).toBe(1);
    expect(detail?.taskCount).toBe(3);
  });

  it("2개 중 1개 완료면 50%, 3개 중 2개 완료면 67% (반올림)", async () => {
    await addTask("A", "done");
    await addTask("B", "todo");
    expect((await store.getProject(projectId))?.progress).toBe(50);
    await addTask("C", "done");
    expect((await store.getProject(projectId))?.progress).toBe(67);
  });

  it("프로젝트 상태: 모두 시작 전이면 시작 전", async () => {
    await addTask("A", "todo");
    await addTask("B", "todo");
    expect((await store.getProject(projectId))?.status).toBe("todo");
  });

  it("프로젝트 상태: 모두 완료면 완료, 100%", async () => {
    await addTask("A", "done");
    await addTask("B", "done");
    const detail = await store.getProject(projectId);
    expect(detail?.status).toBe("done");
    expect(detail?.progress).toBe(100);
  });

  it("프로젝트 상태: 섞여 있으면 진행 중", async () => {
    await addTask("A", "done");
    await addTask("B", "todo");
    expect((await store.getProject(projectId))?.status).toBe("in_progress");
    const other = (await store.createProject({ title: "다른", description: "" })).id;
    await store.createTask(other, { title: "X", description: "", status: "in_progress", urgency: "normal" });
    expect((await store.getProject(other))?.status).toBe("in_progress");
  });

  it("업무 정렬: 미완료 먼저, 긴급 > 중요 > 일반, 같으면 먼저 추가한 순", async () => {
    await addTask("일반1", "todo", "normal");
    await addTask("완료-긴급", "done", "urgent");
    await addTask("중요", "in_progress", "important");
    await addTask("긴급", "todo", "urgent");
    await addTask("일반2", "todo", "normal");
    await addTask("완료-일반", "done", "normal");
    const titles = (await store.getProject(projectId))?.tasks.map((t) => t.title);
    expect(titles).toEqual(["긴급", "중요", "일반1", "일반2", "완료-긴급", "완료-일반"]);
  });
});

describe("프로젝트 수정·삭제", () => {
  beforeEach(async () => {
    await store.prepare();
  });

  it("수정하면 제목과 설명이 바뀐다 (앞뒤 공백 제거)", async () => {
    const { id } = await store.createProject({ title: "옛 제목", description: "옛 설명" });
    await store.updateProject(id, { title: "  새 제목 ", description: " 새 설명 " });
    const detail = await store.getProject(id);
    expect(detail?.title).toBe("새 제목");
    expect(detail?.description).toBe("새 설명");
  });

  it("수정에도 입력 규칙이 적용되고, 거부되면 바뀌지 않는다", async () => {
    const { id } = await store.createProject({ title: "제목", description: "" });
    await expect(store.updateProject(id, { title: " ", description: "" })).rejects.toThrow("제목을 입력해 주세요");
    await expect(store.updateProject(id, { title: "가".repeat(51), description: "" })).rejects.toThrow("50자");
    expect((await store.getProject(id))?.title).toBe("제목");
  });

  it("없는 프로젝트를 수정하면 거부한다", async () => {
    await expect(store.updateProject(99999, { title: "제목", description: "" })).rejects.toThrow("프로젝트를 찾을 수 없어요");
  });

  it("삭제하면 그 프로젝트의 업무도 사라지고, 다른 프로젝트의 업무는 남는다", async () => {
    const target = await store.createProject({ title: "지울 것", description: "" });
    const keep = await store.createProject({ title: "남길 것", description: "" });
    await store.createTask(target.id, { title: "A", description: "", status: "todo", urgency: "urgent" });
    await store.createTask(keep.id, { title: "B", description: "", status: "todo", urgency: "urgent" });

    await store.deleteProject(target.id);

    expect(await store.getProject(target.id)).toBeNull();
    expect((await store.listProjects()).map((p) => p.id)).not.toContain(target.id);
    expect((await store.getProject(keep.id))?.tasks.map((t) => t.title)).toEqual(["B"]);
    // 같은 id로 새 프로젝트가 생겨도 지운 업무가 따라오지 않는다
    const next = await store.createProject({ title: "새 것", description: "" });
    expect((await store.getProject(next.id))?.tasks).toEqual([]);
  });

  it("프로젝트를 모두 지운 뒤 다시 준비해도 데모 데이터가 다시 생기지 않는다", async () => {
    for (const project of await store.listProjects()) {
      await store.deleteProject(project.id);
    }
    await store.prepare();
    expect(await store.listProjects()).toEqual([]);
  });
});

describe("업무 추가·수정·삭제", () => {
  let projectId: number;
  const base = { title: "포스터", description: "", status: "todo" as const, urgency: "normal" as const };

  beforeEach(async () => {
    await store.prepare();
    projectId = (await store.createProject({ title: "졸업 전시", description: "" })).id;
  });

  it("업무를 만들면 프로젝트 상세에 보인다 (앞뒤 공백 제거)", async () => {
    await store.createTask(projectId, { ...base, title: "  포스터  ", description: " 시안 " });
    const [task] = (await store.getProject(projectId))!.tasks;
    expect(task.title).toBe("포스터");
    expect(task.description).toBe("시안");
    expect(task.status).toBe("todo");
    expect(task.urgency).toBe("normal");
    expect(task.dueDate).toBeNull();
  });

  it("업무 마감일을 저장하고 수정·초기화한다", async () => {
    const task = await store.createTask(projectId, { ...base, dueDate: dateOffset(1) });
    expect(task.dueDate).toBe(dateOffset(1));
    await store.updateTask(task.id, { ...base, dueDate: dateOffset(3) });
    expect((await store.getProject(projectId))?.tasks[0].dueDate).toBe(dateOffset(3));
    await store.updateTask(task.id, base);
    expect((await store.getProject(projectId))?.tasks[0].dueDate).toBeNull();
    await expect(store.createTask(projectId, { ...base, dueDate: "2026-13-01" })).rejects.toThrow("마감일 형식");
  });

  it("빈 업무명, 길이 초과는 거부한다", async () => {
    await expect(store.createTask(projectId, { ...base, title: "  " })).rejects.toThrow("업무명을 입력해 주세요");
    await expect(store.createTask(projectId, { ...base, title: "가".repeat(51) })).rejects.toThrow("50자");
    await expect(store.createTask(projectId, { ...base, description: "나".repeat(301) })).rejects.toThrow("300자");
    await expect(store.createTask(projectId, { ...base, title: "가".repeat(50), description: "나".repeat(300) })).resolves.toBeTruthy();
  });

  it("허용되지 않은 진행 상태나 긴급도는 거부한다", async () => {
    await expect(store.createTask(projectId, { ...base, status: "finished" as never })).rejects.toThrow("진행 상태");
    await expect(store.createTask(projectId, { ...base, urgency: "high" as never })).rejects.toThrow("긴급도");
  });

  it("없는 프로젝트에는 업무를 추가할 수 없다", async () => {
    await expect(store.createTask(99999, base)).rejects.toThrow("프로젝트를 찾을 수 없어요");
  });

  it("업무를 수정하면 업무명, 설명, 진행 상태, 긴급도가 모두 바뀐다", async () => {
    const task = await store.createTask(projectId, base);
    await store.updateTask(task.id, { title: "포스터 출력", description: "A2", status: "in_progress", urgency: "urgent" });
    const [updated] = (await store.getProject(projectId))!.tasks;
    expect(updated).toMatchObject({ id: task.id, title: "포스터 출력", description: "A2", status: "in_progress", urgency: "urgent" });
  });

  it("수정에도 입력 규칙이 적용되고, 없는 업무는 거부한다", async () => {
    const task = await store.createTask(projectId, base);
    await expect(store.updateTask(task.id, { ...base, title: "" })).rejects.toThrow("업무명을 입력해 주세요");
    await expect(store.updateTask(99999, base)).rejects.toThrow("업무를 찾을 수 없어요");
    expect((await store.getProject(projectId))!.tasks[0].title).toBe("포스터");
  });

  it("업무를 삭제하면 목록과 진행률에서 빠진다", async () => {
    const a = await store.createTask(projectId, { ...base, title: "A", status: "done" });
    await store.createTask(projectId, { ...base, title: "B" });
    expect((await store.getProject(projectId))!.progress).toBe(50);
    await store.deleteTask(a.id);
    const detail = (await store.getProject(projectId))!;
    expect(detail.tasks.map((t) => t.title)).toEqual(["B"]);
    expect(detail.progress).toBe(0);
  });
});

describe("진행 상태·긴급도 바로 바꾸기", () => {
  let projectId: number;
  let taskId: number;

  beforeEach(async () => {
    await store.prepare();
    projectId = (await store.createProject({ title: "졸업 전시", description: "" })).id;
    taskId = (await store.createTask(projectId, { title: "포스터", description: "시안", status: "todo", urgency: "normal" })).id;
  });

  const task = async () => (await store.getProject(projectId))!.tasks.find((t) => t.id === taskId)!;

  it("진행 상태만 바꾸면 다른 값은 그대로이고 진행률이 반영된다", async () => {
    await store.setTaskStatus(taskId, "done");
    expect(await task()).toMatchObject({ title: "포스터", description: "시안", status: "done", urgency: "normal" });
    expect((await store.getProject(projectId))!.progress).toBe(100);
    await store.setTaskStatus(taskId, "todo");
    expect((await task()).status).toBe("todo");
  });

  it("긴급도만 바꾸면 다른 값은 그대로이고 정렬이 반영된다", async () => {
    await store.createTask(projectId, { title: "먼저 추가한 일반", description: "", status: "todo", urgency: "normal" });
    // 포스터가 먼저 추가돼서 위에 있음 → 다른 업무를 긴급으로 올리면 맨 위로
    const other = (await store.getProject(projectId))!.tasks[1];
    await store.setTaskUrgency(other.id, "urgent");
    const detail = (await store.getProject(projectId))!;
    expect(detail.tasks.map((t) => t.title)).toEqual(["먼저 추가한 일반", "포스터"]);
    expect(detail.tasks[0]).toMatchObject({ urgency: "urgent", status: "todo" });
  });

  it("잘못된 값이나 없는 업무는 거부한다", async () => {
    await expect(store.setTaskStatus(taskId, "finished" as never)).rejects.toThrow("진행 상태");
    await expect(store.setTaskUrgency(taskId, "high" as never)).rejects.toThrow("긴급도");
    await expect(store.setTaskStatus(99999, "done")).rejects.toThrow("업무를 찾을 수 없어요");
    await expect(store.setTaskUrgency(99999, "urgent")).rejects.toThrow("업무를 찾을 수 없어요");
    expect(await task()).toMatchObject({ status: "todo", urgency: "normal" });
  });
});

describe("대시보드 요약", () => {
  // 데모 없이 직접 만든 데이터로 검증한다
  beforeEach(async () => {
    await store.prepare();
    for (const project of await store.listProjects()) await store.deleteProject(project.id);
  });

  const task = (title: string, status: "todo" | "in_progress" | "done", urgency: "normal" | "important" | "urgent") => ({
    title,
    description: "",
    status,
    urgency,
  });

  it("아무것도 없으면 숫자는 모두 0, 목록은 비어 있다", async () => {
    const dashboard = await store.getDashboard();
    expect(dashboard.stats).toEqual({ projectCount: 0, doneTaskCount: 0, urgentTaskCount: 0 });
    expect(dashboard.urgentTasks).toEqual([]);
    expect(dashboard.projects).toEqual([]);
  });

  it("숫자 카드: 전체 프로젝트 수, 모든 프로젝트의 완료 업무 수, 긴급 업무 수", async () => {
    const a = await store.createProject({ title: "A", description: "" });
    const b = await store.createProject({ title: "B", description: "" });
    await store.createProject({ title: "C", description: "" });
    await store.createTask(a.id, task("a1", "done", "urgent"));
    await store.createTask(a.id, task("a2", "todo", "urgent"));
    await store.createTask(b.id, task("b1", "done", "normal"));
    await store.createTask(b.id, task("b2", "in_progress", "urgent"));
    await store.createTask(b.id, task("b3", "todo", "important"));

    const { stats } = await store.getDashboard();
    expect(stats).toEqual({ projectCount: 3, doneTaskCount: 2, urgentTaskCount: 2 });
  });

  it("긴급 업무: 긴급이면서 미완료인 업무만, 소속 프로젝트 이름과 함께", async () => {
    const a = await store.createProject({ title: "포스터", description: "" });
    const b = await store.createProject({ title: "전시", description: "" });
    await store.createTask(a.id, task("완료된 긴급", "done", "urgent"));
    await store.createTask(a.id, task("중요", "todo", "important"));
    await store.createTask(a.id, task("출력", "todo", "urgent"));
    await store.createTask(b.id, task("설치", "in_progress", "urgent"));

    const { urgentTasks } = await store.getDashboard();
    expect(urgentTasks.map((t) => [t.title, t.projectId, t.projectTitle])).toEqual([
      ["출력", a.id, "포스터"],
      ["설치", b.id, "전시"],
    ]);
  });

  it("프로젝트 카드: 최신순, 진행률·완료/전체 수·프로젝트 상태 포함", async () => {
    const old = await store.createProject({ title: "먼저", description: "설명" });
    await store.createProject({ title: "나중", description: "" });
    await store.createTask(old.id, task("1", "done", "normal"));
    await store.createTask(old.id, task("2", "todo", "normal"));
    await store.createTask(old.id, task("3", "todo", "normal"));

    const { projects } = await store.getDashboard();
    expect(projects.map((p) => p.title)).toEqual(["나중", "먼저"]);
    expect(projects[0]).toMatchObject({ progress: 0, doneCount: 0, taskCount: 0, status: "todo" });
    expect(projects[1]).toMatchObject({ description: "설명", progress: 33, doneCount: 1, taskCount: 3, status: "in_progress" });
  });
});

describe("데모 초기화", () => {
  async function snapshot() {
    const projects = await store.listProjects();
    return Promise.all(
      projects.map(async (p) => {
        const detail = (await store.getProject(p.id))!;
        return {
          title: detail.title,
          description: detail.description,
          tasks: detail.tasks.map(({ title, description, status, urgency }) => ({ title, description, status, urgency })),
        };
      }),
    );
  }

  it("사용자가 바꾼 데이터를 지우고 처음 데모 상태로 되돌린다", async () => {
    await store.prepare();
    const demo = await snapshot();

    const added = await store.createProject({ title: "내가 만든 것", description: "" });
    await store.createTask(added.id, { title: "x", description: "", status: "todo", urgency: "urgent" });
    const first = (await store.listProjects()).find((p) => p.title === "웹앱 기획서비스")!;
    await store.updateProject(first.id, { title: "바뀐 제목", description: "" });
    const last = (await store.listProjects()).at(-1)!;
    await store.deleteProject(last.id);

    await store.resetToDemo();

    expect(await snapshot()).toEqual(demo);
  });

  it("테이블이 아직 없어도 초기화할 수 있다", async () => {
    await store.resetToDemo();
    expect((await store.listProjects()).map((p) => p.title)).toEqual(["웹앱 기획서비스", "타이포그래피 포스터", "공모전 브랜딩"]);
  });
});

describe("스키마 준비 - 동시에 시작", () => {
  it("서버 두 개가 빈 DB에서 동시에 준비해도 오류 없이 데모가 한 번만 들어간다", async () => {
    const client = createClient({ url: ":memory:" });
    const a = createStore(client);
    const b = createStore(client);
    await expect(Promise.all([a.prepare(), b.prepare()])).resolves.toBeDefined();
    const projects = await a.listProjects();
    expect(projects).toHaveLength(3);
    const detail = await a.getProject(projects[0].id);
    expect(detail?.tasks).toHaveLength(5);
  });
});

describe("마감일이 있는 우선 업무와 프로젝트", () => {
  beforeEach(async () => {
    await store.prepare();
    for (const project of await store.listProjects()) await store.deleteProject(project.id);
  });

  it("먼저 할 업무에는 미완료 긴급 업무와 2일 이내 업무만 포함한다", async () => {
    const project = await store.createProject({ title: "마감 테스트", description: "" });
    const urgentFarAway = await store.createTask(project.id, {
      title: "긴급",
      description: "",
      status: "todo",
      urgency: "urgent",
      dueDate: dateOffset(10),
    });
    const dueSoon = await store.createTask(project.id, {
      title: "곧 마감",
      description: "",
      status: "in_progress",
      urgency: "normal",
      dueDate: dateOffset(2),
    });
    await store.createTask(project.id, {
      title: "아직 여유",
      description: "",
      status: "todo",
      urgency: "normal",
      dueDate: dateOffset(3),
    });
    await store.createTask(project.id, {
      title: "완료된 긴급",
      description: "",
      status: "done",
      urgency: "urgent",
      dueDate: dateOffset(0),
    });

    expect((await store.getPriorityTasks()).map((task) => task.id)).toEqual([urgentFarAway.id, dueSoon.id]);
  });

  it("마감 임박 프로젝트는 미완료 상태이며 마감일이 2일 이내인 경우만 반환한다", async () => {
    const overdue = await store.createProject({ title: "지난 마감", description: "", dueDate: dateOffset(-1) });
    const upcoming = await store.createProject({ title: "이틀 뒤", description: "", dueDate: dateOffset(2) });
    await store.createProject({ title: "사흘 뒤", description: "", dueDate: dateOffset(3) });
    const completed = await store.createProject({ title: "완료", description: "", dueDate: dateOffset(0) });
    await store.createTask(completed.id, {
      title: "완료 업무",
      description: "",
      status: "done",
      urgency: "normal",
    });

    expect((await store.getDeadlineProjects()).map((project) => project.id)).toEqual([upcoming.id, overdue.id]);
  });

  it("완료된 프로젝트에서 업무 상태를 바꾸면 마감 필터에 다시 포함한다", async () => {
    const project = await store.createProject({ title: "분류 변경", description: "", dueDate: dateOffset(1) });
    const task = await store.createTask(project.id, {
      title: "업무",
      description: "",
      status: "done",
      urgency: "normal",
    });
    expect((await store.getProjectSummaries()).find((item) => item.id === project.id)?.status).toBe("done");
    expect((await store.getDeadlineProjects()).map((item) => item.id)).not.toContain(project.id);

    await store.setTaskStatus(task.id, "in_progress");

    expect((await store.getProjectSummaries()).find((item) => item.id === project.id)?.status).toBe("in_progress");
    expect((await store.getDeadlineProjects()).map((item) => item.id)).toContain(project.id);
  });
});
