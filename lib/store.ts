import type { Client, InStatement } from "@libsql/client";
import { DEMO_PROJECTS } from "./demo-data";
import { DESCRIPTION_MAX, TITLE_MAX } from "./limits";

export type TaskStatus = "todo" | "in_progress" | "done";
export type Urgency = "normal" | "important" | "urgent";

export type Project = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
};

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
    urgency TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal', 'important', 'urgent')),
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
];


/** 사용자 입력이 규칙에 맞지 않을 때 던진다. message는 화면에 그대로 보여 줄 수 있다. */
export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ValidationError";
  }
}

export type ProjectInput = { title: string; description: string };

function cleanProjectInput(input: ProjectInput): ProjectInput {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new ValidationError("제목을 입력해 주세요.");
  if (title.length > TITLE_MAX) throw new ValidationError(`제목은 ${TITLE_MAX}자까지 입력할 수 있어요.`);
  if (description.length > DESCRIPTION_MAX) {
    throw new ValidationError(`설명은 ${DESCRIPTION_MAX}자까지 입력할 수 있어요.`);
  }
  return { title, description };
}

function toProject(row: Record<string, unknown>): Project {
  return {
    id: Number(row.id),
    title: String(row.title),
    description: String(row.description),
    createdAt: String(row.created_at),
  };
}

function demoStatements(): InStatement[] {
  const statements: InStatement[] = [];
  // 목록은 최신(큰 id) 순이므로, 데모 목록의 첫 프로젝트가 맨 위에 오도록 거꾸로 넣는다.
  [...DEMO_PROJECTS].reverse().forEach((project, index) => {
    const projectId = index + 1;
    statements.push({
      sql: "INSERT INTO projects (id, title, description) VALUES (?, ?, ?)",
      args: [projectId, project.title, project.description],
    });
    for (const task of project.tasks) {
      statements.push({
        sql: "INSERT INTO tasks (project_id, title, description, status, urgency) VALUES (?, ?, ?, ?, ?)",
        args: [projectId, task.title, task.description, task.status, task.urgency],
      });
    }
  });
  return statements;
}

export function createStore(db: Client) {
  return {
    /** 테이블이 없으면 만들고, 처음 만든 경우에만 데모 데이터를 넣는다. */
    async prepare(): Promise<void> {
      const existing = await db.execute(
        "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'projects'",
      );
      const firstTime = existing.rows.length === 0;
      await db.batch(
        [...SCHEMA, ...(firstTime ? demoStatements() : [])],
        "write",
      );
    },

    /** 프로젝트 목록 (최신순, 같은 시각이면 id 내림차순) */
    async listProjects(): Promise<Project[]> {
      const result = await db.execute(
        "SELECT id, title, description, created_at FROM projects ORDER BY created_at DESC, id DESC",
      );
      return result.rows.map(toProject);
    },

    async createProject(input: ProjectInput): Promise<Project> {
      const { title, description } = cleanProjectInput(input);
      const result = await db.execute({
        sql: "INSERT INTO projects (title, description) VALUES (?, ?) RETURNING id, title, description, created_at",
        args: [title, description],
      });
      return toProject(result.rows[0]);
    },
  };
}

export type Store = ReturnType<typeof createStore>;
