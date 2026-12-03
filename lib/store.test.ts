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
