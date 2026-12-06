import { createClient, type Client } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { createStore, type ProfileStore, type Store } from "./store";

let client: Client;
let store: Store;
/** 테스트 대부분은 프로필 하나 안에서 동작한다 */
let mine: ProfileStore;
let mineId: number;

<<<<<<< HEAD
function dateOffset(days: number): string {
  return new Date(Date.now() + 9 * 60 * 60 * 1000 + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

beforeEach(() => {
  store = createStore(createClient({ url: ":memory:" }));
=======
beforeEach(async () => {
  client = createClient({ url: ":memory:" });
  store = createStore(client);
  await store.prepare();
  const { profile } = await store.createProfile();
  mineId = profile.id;
  mine = store.forProfile(profile.id);
>>>>>>> main
});

const CODE_PATTERN = /^[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}-[2-9A-HJKMNP-Z]{4}$/;

describe("스키마 준비", () => {
  it("빈 DB를 준비하면 데모 없이 비어 있다", async () => {
    expect(await mine.listProjects()).toEqual([]);
  });

  it("두 번 준비해도 데이터가 그대로다", async () => {
    await mine.createProject({ title: "졸업 전시", description: "" });
    await store.prepare();
    expect((await mine.listProjects()).map((p) => p.title)).toEqual(["졸업 전시"]);
  });

  it("서버 두 개가 빈 DB에서 동시에 준비해도 오류가 없다", async () => {
    const shared = createClient({ url: ":memory:" });
    await expect(Promise.all([createStore(shared).prepare(), createStore(shared).prepare()])).resolves.toBeDefined();
  });

  it("프로필 칸이 없는 예전 DB를 준비하면 기존 데이터는 남고, 어떤 프로필에도 보이지 않는다", async () => {
    const old = createClient({ url: ":memory:" });
    // 프로필 기능 이전의 운영 DB와 같은 모양
    await old.batch(
      [
        `CREATE TABLE projects (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        )`,
        `CREATE TABLE tasks (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          project_id INTEGER NOT NULL REFERENCES projects(id),
          title TEXT NOT NULL,
          description TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'todo',
          urgency TEXT NOT NULL DEFAULT 'normal',
          created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
        )`,
        "INSERT INTO projects (title) VALUES ('예전 프로젝트')",
        "INSERT INTO tasks (project_id, title) VALUES (1, '예전 업무')",
      ],
      "write",
    );

    const upgraded = createStore(old);
    await upgraded.prepare();
    await upgraded.prepare();

    const { profile } = await upgraded.createProfile();
    expect(await upgraded.forProfile(profile.id).listProjects()).toEqual([]);
    const left = await old.execute("SELECT COUNT(*) AS n FROM projects");
    expect(Number(left.rows[0].n)).toBe(1);
  });
});

describe("주인 없는 데이터 옮기기", () => {
  /** 프로필 기능 이전 버전의 앱이 만든 프로젝트처럼, 어느 프로필에도 속하지 않은 프로젝트를 넣는다 */
  async function addUnowned(title: string) {
    const result = await client.execute({ sql: "INSERT INTO projects (title) VALUES (?) RETURNING id", args: [title] });
    const id = Number(result.rows[0].id);
    await client.execute({ sql: "INSERT INTO tasks (project_id, title, urgency) VALUES (?, '옛 업무', 'urgent')", args: [id] });
    return id;
  }

  it("주인 없는 프로젝트와 업무를 프로필로 옮기고, 옮긴 개수를 돌려준다", async () => {
    await mine.createProject({ title: "원래 내 것", description: "" });
    const a = await addUnowned("공용 A");
    await addUnowned("공용 B");

    expect(await store.claimUnowned(mineId)).toBe(2);

    expect((await mine.listProjects()).map((p) => p.title).sort()).toEqual(["공용 A", "공용 B", "원래 내 것"]);
    expect((await mine.getProject(a))?.tasks.map((t) => t.title)).toEqual(["옛 업무"]);
    expect((await mine.getDashboard()).stats.priorityTaskCount).toBe(2);
  });

  it("다른 프로필의 프로젝트는 옮기지 않는다", async () => {
    const { profile } = await store.createProfile();
    const other = store.forProfile(profile.id);
    await other.createProject({ title: "남의 것", description: "" });
    await addUnowned("공용");

    await store.claimUnowned(mineId);

    expect((await other.listProjects()).map((p) => p.title)).toEqual(["남의 것"]);
    expect((await mine.listProjects()).map((p) => p.title)).toEqual(["공용"]);
  });

  it("옮길 것이 없으면 0이고, 다시 실행해도 안전하다", async () => {
    expect(await store.claimUnowned(mineId)).toBe(0);
    await addUnowned("공용");
    expect(await store.claimUnowned(mineId)).toBe(1);
    expect(await store.claimUnowned(mineId)).toBe(0);
  });

  it("주인 없는 데이터가 있는지 알 수 있다", async () => {
    expect(await store.countUnowned()).toBe(0);
    await addUnowned("공용");
    expect(await store.countUnowned()).toBe(1);
  });
});

<<<<<<< HEAD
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
=======
describe("프로필 만들기", () => {
  it("XXXX-XXXX-XXXX 형식의 프로필 코드를 돌려준다", async () => {
    const { code } = await store.createProfile();
    expect(code).toMatch(CODE_PATTERN);
  });

  it("프로필마다 코드가 다르다", async () => {
    const codes = new Set<string>();
    for (let i = 0; i < 20; i++) codes.add((await store.createProfile()).code);
    expect(codes.size).toBe(20);
  });

  it("받은 코드로 같은 프로필을 찾는다", async () => {
    const { profile, code } = await store.createProfile();
    expect(await store.findProfileByCode(code)).toEqual(profile);
  });

  it("새 프로필은 닉네임이 없다", async () => {
    const { profile } = await store.createProfile();
    expect(profile.nickname).toBeNull();
  });

  it("DB에는 코드 원문을 저장하지 않는다", async () => {
    const { code } = await store.createProfile();
    const dump = await client.execute("SELECT * FROM profiles");
    const text = JSON.stringify(dump.rows);
    expect(text).not.toContain(code);
    expect(text).not.toContain(code.replaceAll("-", ""));
  });
});

describe("코드로 프로필 찾기", () => {
  let code: string;
  let profileId: number;

  beforeEach(async () => {
    const created = await store.createProfile();
    code = created.code;
    profileId = created.profile.id;
  });

  it("소문자, `-` 없이, 앞뒤 공백이 있어도 찾는다", async () => {
    for (const typed of [code.toLowerCase(), code.replaceAll("-", ""), `  ${code}\n`, code.replaceAll("-", " ")]) {
      expect((await store.findProfileByCode(typed))?.id, typed).toBe(profileId);
    }
  });

  it("글자 수가 틀리면 찾지 못한다", async () => {
    expect(await store.findProfileByCode(code.slice(0, -1))).toBeNull();
    expect(await store.findProfileByCode(`${code}A`)).toBeNull();
    expect(await store.findProfileByCode("")).toBeNull();
  });

  it("쓰지 않는 글자(0, O, 1, I, L)가 들어 있으면 찾지 못한다", async () => {
    for (const bad of ["0", "O", "1", "I", "L"]) {
      expect(await store.findProfileByCode(`${bad}${code.slice(1)}`)).toBeNull();
    }
  });

  it("형식은 맞지만 없는 코드는 찾지 못한다", async () => {
    const other = code.startsWith("2") ? `3${code.slice(1)}` : `2${code.slice(1)}`;
    expect(await store.findProfileByCode(other)).toBeNull();
    // 찾기를 시도했다고 그 코드의 프로필이 생기지 않는다
    expect(await store.findProfileByCode(other)).toBeNull();
  });
});

describe("닉네임", () => {
  let code: string;
  let profileId: number;

  beforeEach(async () => {
    const created = await store.createProfile();
    code = created.code;
    profileId = created.profile.id;
  });

  it("앞뒤 공백을 없애고 저장하며, 코드로 찾을 때도 함께 온다", async () => {
    expect((await store.forProfile(profileId).setNickname("  예솔 ")).nickname).toBe("예솔");
    expect((await store.findProfileByCode(code))?.nickname).toBe("예솔");
  });

  it("비우거나 공백뿐이면 닉네임이 없어진다", async () => {
    await store.forProfile(profileId).setNickname("예솔");
    expect((await store.forProfile(profileId).setNickname("   ")).nickname).toBeNull();
    expect((await store.findProfileByCode(code))?.nickname).toBeNull();
  });

  it("20자까지 허용하고 넘으면 거부하며, 거부되면 바뀌지 않는다", async () => {
    await expect(store.forProfile(profileId).setNickname("가".repeat(20))).resolves.toMatchObject({ nickname: "가".repeat(20) });
    await expect(store.forProfile(profileId).setNickname("나".repeat(21))).rejects.toThrow("20자");
    expect((await store.findProfileByCode(code))?.nickname).toBe("가".repeat(20));
  });

  it("다른 프로필의 닉네임은 바뀌지 않는다", async () => {
    const other = await store.createProfile();
    await store.forProfile(profileId).setNickname("예솔");
    expect((await store.findProfileByCode(other.code))?.nickname).toBeNull();
  });
});

describe("프로필 분리", () => {
  let other: ProfileStore;
  let theirs: number;
  let theirTask: number;

  beforeEach(async () => {
    const { profile } = await store.createProfile();
    other = store.forProfile(profile.id);
    theirs = (await other.createProject({ title: "남의 프로젝트", description: "설명" })).id;
    theirTask = (await other.createTask(theirs, { title: "남의 업무", description: "", status: "todo", urgency: "urgent" })).id;
  });

  it("다른 프로필의 프로젝트는 목록, 대시보드, 긴급 업무, 상세에 나오지 않는다", async () => {
    await mine.createProject({ title: "내 프로젝트", description: "" });
    expect((await mine.listProjects()).map((p) => p.title)).toEqual(["내 프로젝트"]);
    const dashboard = await mine.getDashboard();
    expect(dashboard.stats).toEqual({ projectCount: 1, doneTaskCount: 0, priorityTaskCount: 0 });
    expect(dashboard.priorityTasks).toEqual([]);
    expect(dashboard.projects.map((p) => p.title)).toEqual(["내 프로젝트"]);
    expect(await mine.getProject(theirs)).toBeNull();
  });

  it("다른 프로필의 프로젝트는 수정·삭제할 수 없고 업무도 추가할 수 없다", async () => {
    await expect(mine.updateProject(theirs, { title: "바꿈", description: "" })).rejects.toThrow("프로젝트를 찾을 수 없어요");
    await expect(mine.createTask(theirs, { title: "끼워 넣기", description: "", status: "todo", urgency: "normal" })).rejects.toThrow(
      "프로젝트를 찾을 수 없어요",
    );
    await mine.deleteProject(theirs);

    const detail = await other.getProject(theirs);
    expect(detail?.title).toBe("남의 프로젝트");
    expect(detail?.tasks.map((t) => t.title)).toEqual(["남의 업무"]);
  });

  it("다른 프로필의 업무는 수정·상태·긴급도 변경·삭제할 수 없다", async () => {
    const input = { title: "바꿈", description: "", status: "done" as const, urgency: "normal" as const };
    await expect(mine.updateTask(theirTask, input)).rejects.toThrow("업무를 찾을 수 없어요");
    await expect(mine.setTaskStatus(theirTask, "done")).rejects.toThrow("업무를 찾을 수 없어요");
    await expect(mine.setTaskUrgency(theirTask, "normal")).rejects.toThrow("업무를 찾을 수 없어요");
    await mine.deleteTask(theirTask);

    const [task] = (await other.getProject(theirs))!.tasks;
    expect(task).toMatchObject({ id: theirTask, title: "남의 업무", status: "todo", urgency: "urgent" });
>>>>>>> main
  });
});

describe("프로젝트 만들기", () => {
  it("만든 프로젝트가 목록 맨 위에 보인다", async () => {
    await mine.createProject({ title: "먼저", description: "" });
    await mine.createProject({ title: "졸업 전시", description: "포트폴리오 정리" });
    const [first] = await mine.listProjects();
    expect(first.title).toBe("졸업 전시");
    expect(first.description).toBe("포트폴리오 정리");
  });

  it("제목과 설명의 앞뒤 공백을 없앤다", async () => {
    const project = await mine.createProject({ title: "  졸업 전시  ", description: "  설명  " });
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
    await expect(mine.createProject({ title: "", description: "" })).rejects.toThrow("제목을 입력해 주세요");
    await expect(mine.createProject({ title: "   ", description: "" })).rejects.toThrow("제목을 입력해 주세요");
  });

  it("제목 50자, 설명 300자까지 허용하고 넘으면 거부한다", async () => {
    await expect(mine.createProject({ title: "가".repeat(50), description: "나".repeat(300) })).resolves.toBeTruthy();
    await expect(mine.createProject({ title: "가".repeat(51), description: "" })).rejects.toThrow("50자");
    await expect(mine.createProject({ title: "제목", description: "나".repeat(301) })).rejects.toThrow("300자");
  });

  it("거부된 프로젝트는 저장되지 않는다", async () => {
    await mine.createProject({ title: "", description: "" }).catch(() => {});
    expect(await mine.listProjects()).toEqual([]);
  });
});

describe("프로젝트 상세 조회", () => {
  let projectId: number;

  beforeEach(async () => {
    projectId = (await mine.createProject({ title: "졸업 전시", description: "" })).id;
  });

  async function addTask(title: string, status: "todo" | "in_progress" | "done", urgency: "normal" | "important" | "urgent" = "normal") {
    return mine.createTask(projectId, { title, description: "", status, urgency });
  }

  it("없는 id는 null을 돌려준다", async () => {
    expect(await mine.getProject(99999)).toBeNull();
  });

  it("제목, 설명과 그 프로젝트의 업무만 함께 온다", async () => {
    await addTask("포스터", "todo");
    const other = (await mine.createProject({ title: "다른", description: "" })).id;
    await mine.createTask(other, { title: "다른 업무", description: "", status: "todo", urgency: "normal" });
    const detail = await mine.getProject(projectId);
    expect(detail?.title).toBe("졸업 전시");
    expect(detail?.tasks.map((t) => t.title)).toEqual(["포스터"]);
  });

  it("업무가 없으면 진행률 0%, 프로젝트 상태 시작 전", async () => {
    const detail = await mine.getProject(projectId);
    expect(detail?.progress).toBe(0);
    expect(detail?.status).toBe("todo");
  });

  it("3개 중 1개 완료면 진행률 33%, 진행 중은 완료로 세지 않는다", async () => {
    await addTask("A", "done");
    await addTask("B", "in_progress");
    await addTask("C", "todo");
    const detail = await mine.getProject(projectId);
    expect(detail?.progress).toBe(33);
    expect(detail?.doneCount).toBe(1);
    expect(detail?.taskCount).toBe(3);
  });

  it("2개 중 1개 완료면 50%, 3개 중 2개 완료면 67% (반올림)", async () => {
    await addTask("A", "done");
    await addTask("B", "todo");
    expect((await mine.getProject(projectId))?.progress).toBe(50);
    await addTask("C", "done");
    expect((await mine.getProject(projectId))?.progress).toBe(67);
  });

  it("프로젝트 상태: 모두 시작 전이면 시작 전", async () => {
    await addTask("A", "todo");
    await addTask("B", "todo");
    expect((await mine.getProject(projectId))?.status).toBe("todo");
  });

  it("프로젝트 상태: 모두 완료면 완료, 100%", async () => {
    await addTask("A", "done");
    await addTask("B", "done");
    const detail = await mine.getProject(projectId);
    expect(detail?.status).toBe("done");
    expect(detail?.progress).toBe(100);
  });

  it("프로젝트 상태: 섞여 있으면 진행 중", async () => {
    await addTask("A", "done");
    await addTask("B", "todo");
    expect((await mine.getProject(projectId))?.status).toBe("in_progress");
    const other = (await mine.createProject({ title: "다른", description: "" })).id;
    await mine.createTask(other, { title: "X", description: "", status: "in_progress", urgency: "normal" });
    expect((await mine.getProject(other))?.status).toBe("in_progress");
  });

  it("업무 정렬: 미완료 먼저, 긴급 > 중요 > 일반, 같으면 먼저 추가한 순", async () => {
    await addTask("일반1", "todo", "normal");
    await addTask("완료-긴급", "done", "urgent");
    await addTask("중요", "in_progress", "important");
    await addTask("긴급", "todo", "urgent");
    await addTask("일반2", "todo", "normal");
    await addTask("완료-일반", "done", "normal");
    const titles = (await mine.getProject(projectId))?.tasks.map((t) => t.title);
    expect(titles).toEqual(["긴급", "중요", "일반1", "일반2", "완료-긴급", "완료-일반"]);
  });
});

describe("프로젝트 수정·삭제", () => {
  it("수정하면 제목과 설명이 바뀐다 (앞뒤 공백 제거)", async () => {
    const { id } = await mine.createProject({ title: "옛 제목", description: "옛 설명" });
    await mine.updateProject(id, { title: "  새 제목 ", description: " 새 설명 " });
    const detail = await mine.getProject(id);
    expect(detail?.title).toBe("새 제목");
    expect(detail?.description).toBe("새 설명");
  });

  it("수정에도 입력 규칙이 적용되고, 거부되면 바뀌지 않는다", async () => {
    const { id } = await mine.createProject({ title: "제목", description: "" });
    await expect(mine.updateProject(id, { title: " ", description: "" })).rejects.toThrow("제목을 입력해 주세요");
    await expect(mine.updateProject(id, { title: "가".repeat(51), description: "" })).rejects.toThrow("50자");
    expect((await mine.getProject(id))?.title).toBe("제목");
  });

  it("없는 프로젝트를 수정하면 거부한다", async () => {
    await expect(mine.updateProject(99999, { title: "제목", description: "" })).rejects.toThrow("프로젝트를 찾을 수 없어요");
  });

  it("삭제하면 그 프로젝트의 업무도 사라지고, 다른 프로젝트의 업무는 남는다", async () => {
    const target = await mine.createProject({ title: "지울 것", description: "" });
    const keep = await mine.createProject({ title: "남길 것", description: "" });
    await mine.createTask(target.id, { title: "A", description: "", status: "todo", urgency: "urgent" });
    await mine.createTask(keep.id, { title: "B", description: "", status: "todo", urgency: "urgent" });

    await mine.deleteProject(target.id);

    expect(await mine.getProject(target.id)).toBeNull();
    expect((await mine.listProjects()).map((p) => p.id)).not.toContain(target.id);
    expect((await mine.getProject(keep.id))?.tasks.map((t) => t.title)).toEqual(["B"]);
    const next = await mine.createProject({ title: "새 것", description: "" });
    expect((await mine.getProject(next.id))?.tasks).toEqual([]);
  });
});

describe("업무 추가·수정·삭제", () => {
  let projectId: number;
  const base = { title: "포스터", description: "", status: "todo" as const, urgency: "normal" as const };

  beforeEach(async () => {
    projectId = (await mine.createProject({ title: "졸업 전시", description: "" })).id;
  });

  it("업무를 만들면 프로젝트 상세에 보인다 (앞뒤 공백 제거)", async () => {
    await mine.createTask(projectId, { ...base, title: "  포스터  ", description: " 시안 " });
    const [task] = (await mine.getProject(projectId))!.tasks;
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
    await expect(mine.createTask(projectId, { ...base, title: "  " })).rejects.toThrow("업무명을 입력해 주세요");
    await expect(mine.createTask(projectId, { ...base, title: "가".repeat(51) })).rejects.toThrow("50자");
    await expect(mine.createTask(projectId, { ...base, description: "나".repeat(301) })).rejects.toThrow("300자");
    await expect(mine.createTask(projectId, { ...base, title: "가".repeat(50), description: "나".repeat(300) })).resolves.toBeTruthy();
  });

  it("허용되지 않은 진행 상태나 긴급도는 거부한다", async () => {
    await expect(mine.createTask(projectId, { ...base, status: "finished" as never })).rejects.toThrow("진행 상태");
    await expect(mine.createTask(projectId, { ...base, urgency: "high" as never })).rejects.toThrow("긴급도");
  });

  it("없는 프로젝트에는 업무를 추가할 수 없다", async () => {
    await expect(mine.createTask(99999, base)).rejects.toThrow("프로젝트를 찾을 수 없어요");
  });

  it("업무를 수정하면 업무명, 설명, 진행 상태, 긴급도가 모두 바뀐다", async () => {
    const task = await mine.createTask(projectId, base);
    await mine.updateTask(task.id, { title: "포스터 출력", description: "A2", status: "in_progress", urgency: "urgent" });
    const [updated] = (await mine.getProject(projectId))!.tasks;
    expect(updated).toMatchObject({ id: task.id, title: "포스터 출력", description: "A2", status: "in_progress", urgency: "urgent" });
  });

  it("수정에도 입력 규칙이 적용되고, 없는 업무는 거부한다", async () => {
    await mine.createTask(projectId, base);
    const [task] = (await mine.getProject(projectId))!.tasks;
    await expect(mine.updateTask(task.id, { ...base, title: "" })).rejects.toThrow("업무명을 입력해 주세요");
    await expect(mine.updateTask(99999, base)).rejects.toThrow("업무를 찾을 수 없어요");
    expect((await mine.getProject(projectId))!.tasks[0].title).toBe("포스터");
  });

  it("업무를 삭제하면 목록과 진행률에서 빠진다", async () => {
    const a = await mine.createTask(projectId, { ...base, title: "A", status: "done" });
    await mine.createTask(projectId, { ...base, title: "B" });
    expect((await mine.getProject(projectId))!.progress).toBe(50);
    await mine.deleteTask(a.id);
    const detail = (await mine.getProject(projectId))!;
    expect(detail.tasks.map((t) => t.title)).toEqual(["B"]);
    expect(detail.progress).toBe(0);
  });
});

describe("진행 상태·긴급도 바로 바꾸기", () => {
  let projectId: number;
  let taskId: number;

  beforeEach(async () => {
    projectId = (await mine.createProject({ title: "졸업 전시", description: "" })).id;
    taskId = (await mine.createTask(projectId, { title: "포스터", description: "시안", status: "todo", urgency: "normal" })).id;
  });

  const task = async () => (await mine.getProject(projectId))!.tasks.find((t) => t.id === taskId)!;

  it("진행 상태만 바꾸면 다른 값은 그대로이고 진행률이 반영된다", async () => {
    await mine.setTaskStatus(taskId, "done");
    expect(await task()).toMatchObject({ title: "포스터", description: "시안", status: "done", urgency: "normal" });
    expect((await mine.getProject(projectId))!.progress).toBe(100);
    await mine.setTaskStatus(taskId, "todo");
    expect((await task()).status).toBe("todo");
  });

  it("긴급도만 바꾸면 다른 값은 그대로이고 정렬이 반영된다", async () => {
    await mine.createTask(projectId, { title: "먼저 추가한 일반", description: "", status: "todo", urgency: "normal" });
    const other = (await mine.getProject(projectId))!.tasks[1];
    await mine.setTaskUrgency(other.id, "urgent");
    const detail = (await mine.getProject(projectId))!;
    expect(detail.tasks.map((t) => t.title)).toEqual(["먼저 추가한 일반", "포스터"]);
    expect(detail.tasks[0]).toMatchObject({ urgency: "urgent", status: "todo" });
  });

  it("잘못된 값이나 없는 업무는 거부한다", async () => {
    await expect(mine.setTaskStatus(taskId, "finished" as never)).rejects.toThrow("진행 상태");
    await expect(mine.setTaskUrgency(taskId, "high" as never)).rejects.toThrow("긴급도");
    await expect(mine.setTaskStatus(99999, "done")).rejects.toThrow("업무를 찾을 수 없어요");
    await expect(mine.setTaskUrgency(99999, "urgent")).rejects.toThrow("업무를 찾을 수 없어요");
    expect(await task()).toMatchObject({ status: "todo", urgency: "normal" });
  });
});

describe("대시보드 요약", () => {
  const task = (title: string, status: "todo" | "in_progress" | "done", urgency: "normal" | "important" | "urgent") => ({
    title,
    description: "",
    status,
    urgency,
  });

  it("아무것도 없으면 숫자는 모두 0, 목록은 비어 있다", async () => {
    const dashboard = await mine.getDashboard();
    expect(dashboard.stats).toEqual({ projectCount: 0, doneTaskCount: 0, priorityTaskCount: 0 });
    expect(dashboard.priorityTasks).toEqual([]);
    expect(dashboard.projects).toEqual([]);
  });

  it("숫자 카드: 전체 프로젝트 수, 모든 프로젝트의 완료 업무 수, 긴급 업무 수", async () => {
    const a = await mine.createProject({ title: "A", description: "" });
    const b = await mine.createProject({ title: "B", description: "" });
    await mine.createProject({ title: "C", description: "" });
    await mine.createTask(a.id, task("a1", "done", "urgent"));
    await mine.createTask(a.id, task("a2", "todo", "urgent"));
    await mine.createTask(b.id, task("b1", "done", "normal"));
    await mine.createTask(b.id, task("b2", "in_progress", "urgent"));
    await mine.createTask(b.id, task("b3", "todo", "important"));

    const { stats } = await mine.getDashboard();
    expect(stats).toEqual({ projectCount: 3, doneTaskCount: 2, priorityTaskCount: 2 });
  });

  it("마감일이 없으면 먼저 할 업무는 미완료 긴급 업무만, 진행률 낮은 프로젝트 먼저, 소속 프로젝트 이름과 함께", async () => {
    const a = await mine.createProject({ title: "포스터", description: "" });
    const b = await mine.createProject({ title: "전시", description: "" });
    await mine.createTask(a.id, task("완료된 긴급", "done", "urgent"));
    await mine.createTask(a.id, task("중요", "todo", "important"));
    await mine.createTask(a.id, task("출력", "todo", "urgent"));
    await mine.createTask(b.id, task("설치", "in_progress", "urgent"));

    const { priorityTasks } = await mine.getDashboard();
    expect(priorityTasks.map((t) => [t.title, t.projectId, t.projectTitle])).toEqual([
      ["설치", b.id, "전시"],
      ["출력", a.id, "포스터"],
    ]);
  });

  it("프로젝트 카드: 진행률 낮은 순, 진행률·완료/전체 수·프로젝트 상태 포함", async () => {
    const old = await mine.createProject({ title: "먼저", description: "설명" });
    await mine.createProject({ title: "나중", description: "" });
    await mine.createTask(old.id, task("1", "done", "normal"));
    await mine.createTask(old.id, task("2", "todo", "normal"));
    await mine.createTask(old.id, task("3", "todo", "normal"));

    const { projects } = await mine.getDashboard();
    expect(projects.map((p) => p.title)).toEqual(["나중", "먼저"]);
    expect(projects[0]).toMatchObject({ progress: 0, doneCount: 0, taskCount: 0, status: "todo" });
    expect(projects[1]).toMatchObject({ description: "설명", progress: 33, doneCount: 1, taskCount: 3, status: "in_progress" });
  });
});

async function snapshot(target: ProfileStore) {
  const projects = await target.listProjects();
  return Promise.all(
    projects.map(async (p) => {
      const detail = (await target.getProject(p.id))!;
      return {
        title: detail.title,
        description: detail.description,
        tasks: detail.tasks.map(({ title, description, status, urgency }) => ({ title, description, status, urgency })),
      };
    }),
  );
}

describe("예시 프로젝트 불러오기", () => {
  it("빈 프로필에 데모 프로젝트를 데모 목록 순서대로 넣는다", async () => {
    expect(await mine.loadDemo()).toBe(true);
    const projects = await snapshot(mine);
    expect(projects.map((p) => p.title)).toEqual(["웹앱 기획서비스", "타이포그래피 포스터", "공모전 브랜딩"]);
    expect(projects[0].tasks.map((t) => t.title)).toEqual(["Turso DB 연결", "Vercel 배포", "발표 자료 준비", "기획서 작성", "화면 스케치"]);
  });

  it("두 번 불러도 한 번만 들어간다", async () => {
    await Promise.all([mine.loadDemo(), mine.loadDemo()]);
    expect(await mine.loadDemo()).toBe(false);
    expect(await mine.listProjects()).toHaveLength(3);
  });

  it("프로젝트가 하나라도 있으면 아무것도 넣지 않는다", async () => {
    const mineOnly = await mine.createProject({ title: "내 것", description: "" });
    expect(await mine.loadDemo()).toBe(false);
    expect((await mine.listProjects()).map((p) => p.id)).toEqual([mineOnly.id]);
    expect((await mine.getProject(mineOnly.id))?.tasks).toEqual([]);
  });

  it("모두 지운 뒤에는 다시 불러올 수 있다", async () => {
    await mine.loadDemo();
    for (const project of await mine.listProjects()) await mine.deleteProject(project.id);
    expect(await mine.loadDemo()).toBe(true);
    expect(await mine.listProjects()).toHaveLength(3);
  });

  it("다른 프로필에는 아무것도 들어가지 않는다", async () => {
    const { profile } = await store.createProfile();
    const other = store.forProfile(profile.id);
    await mine.loadDemo();
    expect(await other.listProjects()).toEqual([]);
    // 다른 프로필은 따로 불러올 수 있다
    expect(await other.loadDemo()).toBe(true);
    expect(await mine.listProjects()).toHaveLength(3);
  });
});

describe("데모 초기화", () => {
  it("그 프로필의 데이터를 지우고 데모 목록 순서대로 데모를 넣는다", async () => {
    const added = await mine.createProject({ title: "내가 만든 것", description: "" });
    await mine.createTask(added.id, { title: "x", description: "", status: "todo", urgency: "urgent" });

    await mine.resetToDemo();
    const first = await snapshot(mine);
    expect(first.map((p) => p.title)).toEqual(["웹앱 기획서비스", "타이포그래피 포스터", "공모전 브랜딩"]);
    expect(first[0].tasks).toHaveLength(5);

    await mine.resetToDemo();
    expect(await snapshot(mine)).toEqual(first);
  });

  it("다른 프로필은 건드리지 않는다", async () => {
    const { profile } = await store.createProfile();
    const other = store.forProfile(profile.id);
    const keep = await other.createProject({ title: "남의 것", description: "" });
    await other.createTask(keep.id, { title: "남의 업무", description: "", status: "done", urgency: "normal" });

    await mine.resetToDemo();

    const after = await snapshot(other);
    expect(after).toEqual([
      { title: "남의 것", description: "", tasks: [{ title: "남의 업무", description: "", status: "done", urgency: "normal" }] },
    ]);
  });
});

describe("마감일", () => {
  // 한국 시간 2026-12-04(금) 12:00
  const NOW = new Date("2026-12-04T03:00:00Z");
  let dated: ProfileStore;
  let datedStore: Store;

  beforeEach(async () => {
    datedStore = createStore(client, { now: () => NOW });
    const { profile } = await datedStore.createProfile();
    dated = datedStore.forProfile(profile.id);
  });

  const make = (dueDate: string, title = "과제") => dated.createProject({ title, description: "", dueDate });

  it("마감일을 저장하고, 수정으로 바꾸거나 지울 수 있다", async () => {
    const { id, dueDate } = await make("2026-12-08");
    expect(dueDate).toBe("2026-12-08");
    await dated.updateProject(id, { title: "과제", description: "", dueDate: "2026-12-20" });
    expect((await dated.getProject(id))?.dueDate).toBe("2026-12-20");
    await dated.updateProject(id, { title: "과제", description: "", dueDate: "" });
    expect((await dated.getProject(id))?.dueDate).toBeNull();
  });

  it("마감일은 선택 사항이다", async () => {
    expect((await dated.createProject({ title: "과제", description: "" })).dueDate).toBeNull();
    expect((await make("  ")).dueDate).toBeNull();
  });

  it("형식이 틀리거나 없는 날짜는 거부하고, 지난 날짜는 허용한다", async () => {
    for (const bad of ["2026/12/08", "12-08", "2026-13-01", "2026-02-30", "내일"]) {
      await expect(make(bad), bad).rejects.toThrow("마감일 형식이 올바르지 않아요");
    }
    await expect(make("2026-11-01")).resolves.toMatchObject({ dueDate: "2026-11-01" });
  });

  it("남은 일수와 임박: D-3은 임박이 아니고, D-2·D-day·지난 날은 임박이다", async () => {
    const cases: [string, number, boolean][] = [
      ["2026-12-07", 3, false],
      ["2026-12-06", 2, true],
      ["2026-12-04", 0, true],
      ["2026-12-01", -3, true],
    ];
    for (const [due, daysLeft, imminent] of cases) {
      const { id } = await make(due);
      expect(await dated.getProject(id), due).toMatchObject({ daysLeft, imminent });
    }
    const { id } = await dated.createProject({ title: "없음", description: "" });
    expect(await dated.getProject(id)).toMatchObject({ daysLeft: null, imminent: false });
  });

  it("완료된 프로젝트는 마감이 지나도 임박이 아니다", async () => {
    const { id } = await make("2026-12-01");
    await dated.createTask(id, { title: "끝", description: "", status: "done", urgency: "urgent" });
    // 완료된 프로젝트에는 D-day 배지도 없다
    expect(await dated.getProject(id)).toMatchObject({ status: "done", daysLeft: null, imminent: false });
  });

  it("대시보드 프로젝트 카드에도 남은 일수와 임박이 온다", async () => {
    await make("2026-12-05");
    const [card] = (await dated.getDashboard()).projects;
    expect(card).toMatchObject({ dueDate: "2026-12-05", daysLeft: 1, imminent: true });
  });

  it("날짜는 한국 시간으로 센다 (UTC 15:00이면 한국은 다음 날 0시)", async () => {
    const before = createStore(client, { now: () => new Date("2026-12-04T14:59:00Z") });
    const after = createStore(client, { now: () => new Date("2026-12-04T15:00:00Z") });
    const { profile } = await before.createProfile();
    const { id } = await before.forProfile(profile.id).createProject({ title: "과제", description: "", dueDate: "2026-12-06" });
    expect((await before.forProfile(profile.id).getProject(id))?.daysLeft).toBe(2);
    expect((await after.forProfile(profile.id).getProject(id))?.daysLeft).toBe(1);
  });

  it("예시 프로젝트는 불러온 날 기준으로 마감일이 들어간다", async () => {
    await dated.loadDemo();
    const byTitle = Object.fromEntries((await dated.listProjects()).map((p) => [p.title, p.dueDate]));
    expect(byTitle).toEqual({ "웹앱 기획서비스": "2026-12-05", "타이포그래피 포스터": "2026-12-09", "공모전 브랜딩": "2026-12-18" });
  });

  it("마감일 칸이 없는 예전 DB를 준비하면 칸이 추가되고 데이터가 남는다", async () => {
    const old = createClient({ url: ":memory:" });
    const oldStore = createStore(old);
    await oldStore.prepare();
    const { profile } = await oldStore.createProfile();
    await oldStore.forProfile(profile.id).createProject({ title: "예전", description: "" });
    // 마감일 기능 이전 모양으로 되돌린다
    await old.execute("ALTER TABLE projects DROP COLUMN due_date");

    await oldStore.prepare();
    await oldStore.prepare();
    const [project] = await oldStore.forProfile(profile.id).listProjects();
    expect(project).toMatchObject({ title: "예전", dueDate: null });
  });
});

describe("대시보드 프로젝트 순서 (날짜 우선)", () => {
  // 한국 시간 2026-12-04 12:00
  let dated: ProfileStore;

  beforeEach(async () => {
    const datedStore = createStore(client, { now: () => new Date("2026-12-04T03:00:00Z") });
    const { profile } = await datedStore.createProfile();
    dated = datedStore.forProfile(profile.id);
  });

  async function project(title: string, dueDate: string | null, tasks: ["todo" | "in_progress" | "done", "normal" | "urgent"][] = []) {
    const { id } = await dated.createProject({ title, description: "", dueDate });
    for (const [status, urgency] of tasks) {
      await dated.createTask(id, { title: `${title} 업무`, description: "", status, urgency });
    }
    return id;
  }

  const order = async () => (await dated.getDashboard()).projects.map((p) => p.title);

  it("임박+긴급 → 임박 → 긴급 → 나머지 → 완료", async () => {
    await project("완료", "2026-12-04", [["done", "urgent"]]);
    await project("나머지", "2026-12-20", [["todo", "normal"]]);
    await project("긴급만", "2026-12-30", [["todo", "urgent"]]);
    await project("임박만", "2026-12-06", [["todo", "normal"]]);
    await project("임박+긴급", "2026-12-06", [["todo", "urgent"]]);
    expect(await order()).toEqual(["임박+긴급", "임박만", "긴급만", "나머지", "완료"]);
  });

  it("완료된 긴급 업무는 긴급으로 치지 않는다", async () => {
    await project("긴급 끝냄", null, [["done", "urgent"], ["todo", "normal"]]);
    await project("긴급 남음", null, [["todo", "urgent"]]);
    expect(await order()).toEqual(["긴급 남음", "긴급 끝냄"]);
  });

  it("마감이 지났는데 끝나지 않은 프로젝트는 임박으로 위에 남는다", async () => {
    await project("여유", "2026-12-10", [["todo", "urgent"]]);
    await project("지남", "2026-11-30", [["todo", "normal"]]);
    expect(await order()).toEqual(["지남", "여유"]);
  });

  it("같은 단계 안에서는 마감일 이른 순, 마감일 없는 것은 뒤", async () => {
    await project("없음", null);
    await project("12/25", "2026-12-25");
    await project("12/10", "2026-12-10");
    expect(await order()).toEqual(["12/10", "12/25", "없음"]);
  });

  it("마감일이 같으면 진행률이 낮은 프로젝트가 먼저, 그다음 최근에 만든 순", async () => {
    await project("반쯤", "2026-12-05", [["done", "normal"], ["todo", "normal"]]);
    await project("시작 전", "2026-12-05", [["todo", "normal"]]);
    await project("먼저 만든 빈 것", null);
    await project("나중에 만든 빈 것", null);
    expect(await order()).toEqual(["시작 전", "반쯤", "나중에 만든 빈 것", "먼저 만든 빈 것"]);
  });
});

describe("먼저 할 업무", () => {
  // 한국 시간 2026-12-04 12:00
  let dated: ProfileStore;

  beforeEach(async () => {
    const datedStore = createStore(client, { now: () => new Date("2026-12-04T03:00:00Z") });
    const { profile } = await datedStore.createProfile();
    dated = datedStore.forProfile(profile.id);
  });

  type Spec = [title: string, status: "todo" | "in_progress" | "done", urgency: "normal" | "important" | "urgent"];
  async function project(title: string, dueDate: string | null, tasks: Spec[]) {
    const { id } = await dated.createProject({ title, description: "", dueDate });
    for (const [taskTitle, status, urgency] of tasks) {
      await dated.createTask(id, { title: taskTitle, description: "", status, urgency });
    }
    return id;
  }
  const titles = async () => (await dated.getDashboard()).priorityTasks.map((t) => t.title);

  it("임박 프로젝트의 긴급 업무 → 임박 프로젝트의 나머지 → 여유 있는 프로젝트의 긴급 업무, 그 밖은 빠진다", async () => {
    await project("여유", "2026-12-20", [
      ["여유-긴급", "todo", "urgent"],
      ["여유-일반", "todo", "normal"],
    ]);
    await project("임박", "2026-12-05", [
      ["임박-일반", "todo", "normal"],
      ["임박-긴급", "todo", "urgent"],
      ["임박-끝남", "done", "urgent"],
    ]);
    await project("끝난 프로젝트", "2026-12-04", [["끝", "done", "urgent"]]);

    expect(await titles()).toEqual(["임박-긴급", "임박-일반", "여유-긴급"]);
    const { stats, priorityTasks } = await dated.getDashboard();
    expect(stats.priorityTaskCount).toBe(3);
    expect(priorityTasks[0]).toMatchObject({ projectTitle: "임박", projectDueDate: "2026-12-05", daysLeft: 1, imminent: true });
    expect(priorityTasks[2]).toMatchObject({ projectTitle: "여유", daysLeft: 16, imminent: false });
  });

  it("같은 단계에서는 마감일 이른 프로젝트 → 진행률 낮은 프로젝트의 업무가 먼저", async () => {
    await project("12/06 반쯤", "2026-12-06", [
      ["반쯤-끝", "done", "normal"],
      ["반쯤-남음", "todo", "normal"],
    ]);
    await project("12/06 시작 전", "2026-12-06", [["시작 전-남음", "todo", "normal"]]);
    await project("12/05", "2026-12-05", [["12/05-남음", "todo", "normal"]]);
    expect(await titles()).toEqual(["12/05-남음", "시작 전-남음", "반쯤-남음"]);
  });

  it("같은 프로젝트에서는 시작 전 → 진행 중, 그다음 긴급도 높은 순, 그다음 먼저 추가한 순", async () => {
    await project("임박", "2026-12-04", [
      ["진행 중-중요", "in_progress", "important"],
      ["시작 전-일반", "todo", "normal"],
      ["시작 전-중요", "todo", "important"],
      ["시작 전-일반2", "todo", "normal"],
    ]);
    expect(await titles()).toEqual(["시작 전-중요", "시작 전-일반", "시작 전-일반2", "진행 중-중요"]);
  });

  it("마감 지난 미완료 프로젝트의 업무도 먼저 할 업무다", async () => {
    await project("지남", "2026-11-28", [["밀린 일", "in_progress", "normal"]]);
    expect(await titles()).toEqual(["밀린 일"]);
    expect((await dated.getDashboard()).priorityTasks[0]).toMatchObject({ daysLeft: -6, imminent: true });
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
