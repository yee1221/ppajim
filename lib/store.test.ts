import { createClient } from "@libsql/client";
import { beforeEach, describe, expect, it } from "vitest";
import { createStore, type Store } from "./store";

let store: Store;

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
