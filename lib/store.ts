import type { Client, InStatement } from "@libsql/client";
import { DEMO_PROJECTS } from "./demo-data";
import { DESCRIPTION_MAX, NICKNAME_MAX, TITLE_MAX } from "./limits";
import { generateProfileCode, hashProfileCode, normalizeProfileCode } from "./profile-code";

/** 진행 상태·긴급도 값의 단일 출처. 화면 순서도 이 순서를 따른다. */
export const TASK_STATUSES = ["todo", "in_progress", "done"] as const;
export const URGENCIES = ["normal", "important", "urgent"] as const;

export type TaskStatus = (typeof TASK_STATUSES)[number];
export type Urgency = (typeof URGENCIES)[number];
/** 프로젝트 상태: 업무들의 진행 상태로부터 정해지는 값 (GLOSSARY.md) */
export type ProjectStatus = TaskStatus;

export type Project = {
  id: number;
  title: string;
  description: string;
  createdAt: string;
};

export type Task = {
  id: number;
  projectId: number;
  title: string;
  description: string;
  status: TaskStatus;
  urgency: Urgency;
  createdAt: string;
};

export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
  urgency: Urgency;
};

/** 프로젝트 요약: 진행률(%), 완료 업무 수, 전체 업무 수, 프로젝트 상태 */
export type ProjectSummary = {
  progress: number;
  doneCount: number;
  taskCount: number;
  status: ProjectStatus;
};

export type ProjectDetail = Project & ProjectSummary & { tasks: Task[] };

export type UrgentTask = Task & { projectTitle: string };

export type Dashboard = {
  stats: { projectCount: number; doneTaskCount: number; urgentTaskCount: number };
  urgentTasks: UrgentTask[];
  projects: (Project & ProjectSummary)[];
};

const TASK_COLUMNS = "id, project_id, title, description, status, urgency, created_at";

/** 업무 정렬: 미완료 먼저 → 긴급 > 중요 > 일반 → 먼저 추가한 순 */
const TASK_ORDER = `(status = 'done') ASC,
  CASE urgency WHEN 'urgent' THEN 0 WHEN 'important' THEN 1 ELSE 2 END ASC,
  created_at ASC, id ASC`;

function toTask(row: Record<string, unknown>): Task {
  return {
    id: Number(row.id),
    projectId: Number(row.project_id),
    title: String(row.title),
    description: String(row.description),
    status: row.status as TaskStatus,
    urgency: row.urgency as Urgency,
    createdAt: String(row.created_at),
  };
}

/** 진행률 = 완료 ÷ 전체 × 100 (반올림, 업무 없으면 0). 프로젝트 상태는 업무 상태로 정한다. */
function summarizeCounts(counts: { done: number; todo: number; total: number }): ProjectSummary {
  const { done, todo, total } = counts;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);
  const status: ProjectStatus =
    total === 0 || todo === total ? "todo" : done === total ? "done" : "in_progress";
  return { progress, doneCount: done, taskCount: total, status };
}

function summarize(tasks: Task[]): ProjectSummary {
  return summarizeCounts({
    done: tasks.filter((t) => t.status === "done").length,
    todo: tasks.filter((t) => t.status === "todo").length,
    total: tasks.length,
  });
}

const TABLES: string[] = [
  `CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code_hash TEXT NOT NULL UNIQUE,
    nickname TEXT,
    demo_token TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    profile_id INTEGER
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

const PROFILE_INDEX = "CREATE INDEX IF NOT EXISTS projects_profile_id ON projects(profile_id)";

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

function isTaskStatus(value: unknown): value is TaskStatus {
  return (TASK_STATUSES as readonly unknown[]).includes(value);
}

function isUrgency(value: unknown): value is Urgency {
  return (URGENCIES as readonly unknown[]).includes(value);
}

function cleanTaskInput(input: TaskInput): TaskInput {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new ValidationError("업무명을 입력해 주세요.");
  if (title.length > TITLE_MAX) throw new ValidationError(`업무명은 ${TITLE_MAX}자까지 입력할 수 있어요.`);
  if (description.length > DESCRIPTION_MAX) {
    throw new ValidationError(`설명은 ${DESCRIPTION_MAX}자까지 입력할 수 있어요.`);
  }
  if (!isTaskStatus(input.status)) throw new ValidationError("진행 상태 값이 올바르지 않아요.");
  if (!isUrgency(input.urgency)) throw new ValidationError("긴급도 값이 올바르지 않아요.");
  return { title, description, status: input.status, urgency: input.urgency };
}

function toProject(row: Record<string, unknown>): Project {
  return {
    id: Number(row.id),
    title: String(row.title),
    description: String(row.description),
    createdAt: String(row.created_at),
  };
}

/** 프로필: 한 사람이 쓰는 프로젝트와 업무 전체를 담는 단위 (GLOSSARY.md) */
export type Profile = {
  id: number;
  nickname: string | null;
  createdAt: string;
};

function toProfile(row: Record<string, unknown>): Profile {
  return {
    id: Number(row.id),
    nickname: row.nickname === null || row.nickname === undefined ? null : String(row.nickname),
    createdAt: String(row.created_at),
  };
}

const PROFILE_COLUMNS = "id, nickname, created_at";

/**
 * 데모 프로젝트를 한 프로필에 넣는 문장들. 하나의 쓰기 묶음(batch) 안에서 실행해야 한다.
 * guard(SQL 조건)가 거짓이면 아무것도 넣지 않는다.
 */
type SqlCondition = { sql: string; args: (string | number)[] };

function demoStatements(profileId: number, guard: SqlCondition = { sql: "1", args: [] }): InStatement[] {
  const statements: InStatement[] = [];
  // 목록은 최신(큰 id) 순이므로, 데모 목록의 첫 프로젝트가 맨 위에 오도록 거꾸로 넣는다.
  for (const project of [...DEMO_PROJECTS].reverse()) {
    statements.push({
      sql: `INSERT INTO projects (profile_id, title, description) SELECT ?, ?, ? WHERE ${guard.sql}`,
      args: [profileId, project.title, project.description, ...guard.args],
    });
    for (const task of project.tasks) {
      // 방금 넣은 프로젝트 = 이 프로필에서 가장 큰 id
      statements.push({
        sql: `INSERT INTO tasks (project_id, title, description, status, urgency)
              SELECT id, ?, ?, ?, ? FROM projects
              WHERE id = (SELECT MAX(id) FROM projects WHERE profile_id = ?) AND ${guard.sql}`,
        args: [task.title, task.description, task.status, task.urgency, profileId, ...guard.args],
      });
    }
  }
  return statements;
}

/** 이 프로필의 프로젝트 id 목록 (업무가 이 프로필 것인지 확인할 때 쓴다) */
const OWN_PROJECT_IDS = "SELECT id FROM projects WHERE profile_id = ?";

/** 프로필 하나 안에서만 프로젝트·업무를 읽고 쓰는 저장소 */
function createProfileStore(db: Client, profileId: number) {
  return {
    profileId,

    /** 프로젝트 목록 (최신순, 같은 시각이면 id 내림차순) */
    async listProjects(): Promise<Project[]> {
      const result = await db.execute({
        sql: `SELECT id, title, description, created_at FROM projects
              WHERE profile_id = ? ORDER BY created_at DESC, id DESC`,
        args: [profileId],
      });
      return result.rows.map(toProject);
    },

    async createProject(input: ProjectInput): Promise<Project> {
      const { title, description } = cleanProjectInput(input);
      const result = await db.execute({
        sql: `INSERT INTO projects (profile_id, title, description) VALUES (?, ?, ?)
              RETURNING id, title, description, created_at`,
        args: [profileId, title, description],
      });
      return toProject(result.rows[0]);
    },

    async updateProject(id: number, input: ProjectInput): Promise<void> {
      const { title, description } = cleanProjectInput(input);
      const result = await db.execute({
        sql: "UPDATE projects SET title = ?, description = ? WHERE id = ? AND profile_id = ?",
        args: [title, description, id, profileId],
      });
      if (result.rowsAffected === 0) throw new ValidationError("프로젝트를 찾을 수 없어요.");
    },

    /** 프로젝트와 그 업무를 한 번에 지운다. 외래키 설정과 관계없이 업무를 먼저 지운다. */
    async deleteProject(id: number): Promise<void> {
      await db.batch(
        [
          {
            sql: "DELETE FROM tasks WHERE project_id IN (SELECT id FROM projects WHERE id = ? AND profile_id = ?)",
            args: [id, profileId],
          },
          { sql: "DELETE FROM projects WHERE id = ? AND profile_id = ?", args: [id, profileId] },
        ],
        "write",
      );
    },

    /** 프로젝트 하나와 그 업무 목록(정렬됨), 진행률, 프로젝트 상태. 없거나 남의 것이면 null. */
    async getProject(id: number): Promise<ProjectDetail | null> {
      const [projectResult, taskResult] = await db.batch(
        [
          {
            sql: "SELECT id, title, description, created_at FROM projects WHERE id = ? AND profile_id = ?",
            args: [id, profileId],
          },
          {
            sql: `SELECT ${TASK_COLUMNS} FROM tasks
                  WHERE project_id = ? AND project_id IN (${OWN_PROJECT_IDS})
                  ORDER BY ${TASK_ORDER}`,
            args: [id, profileId],
          },
        ],
        "read",
      );
      if (projectResult.rows.length === 0) return null;
      const tasks = taskResult.rows.map(toTask);
      return { ...toProject(projectResult.rows[0]), tasks, ...summarize(tasks) };
    },

    /** 대시보드: 숫자 카드, 긴급 업무 목록, 프로젝트 카드 목록 */
    async getDashboard(): Promise<Dashboard> {
      const [projectResult, urgentResult] = await db.batch(
        [
          {
            sql: `SELECT p.id, p.title, p.description, p.created_at,
                    COUNT(t.id) AS total,
                    COALESCE(SUM(t.status = 'done'), 0) AS done,
                    COALESCE(SUM(t.status = 'todo'), 0) AS todo
                  FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
                  WHERE p.profile_id = ?
                  GROUP BY p.id
                  ORDER BY p.created_at DESC, p.id DESC`,
            args: [profileId],
          },
          {
            sql: `SELECT ${TASK_COLUMNS.split(", ").map((c) => `t.${c}`).join(", ")}, p.title AS project_title
                  FROM tasks t JOIN projects p ON p.id = t.project_id
                  WHERE p.profile_id = ? AND t.urgency = 'urgent' AND t.status != 'done'
                  ORDER BY t.created_at ASC, t.id ASC`,
            args: [profileId],
          },
        ],
        "read",
      );

      const projects = projectResult.rows.map((row) => ({
        ...toProject(row),
        ...summarizeCounts({ done: Number(row.done), todo: Number(row.todo), total: Number(row.total) }),
      }));
      const urgentTasks = urgentResult.rows.map((row) => ({
        ...toTask(row),
        projectTitle: String(row.project_title),
      }));

      return {
        stats: {
          projectCount: projects.length,
          doneTaskCount: projects.reduce((sum, p) => sum + p.doneCount, 0),
          urgentTaskCount: urgentTasks.length,
        },
        urgentTasks,
        projects,
      };
    },

    async createTask(projectId: number, input: TaskInput): Promise<Task> {
      const { title, description, status, urgency } = cleanTaskInput(input);
      // 이 프로필의 프로젝트가 있을 때만 넣는다 (외래키 설정에 기대지 않음)
      const result = await db.execute({
        sql: `INSERT INTO tasks (project_id, title, description, status, urgency)
              SELECT id, ?, ?, ?, ? FROM projects WHERE id = ? AND profile_id = ?
              RETURNING ${TASK_COLUMNS}`,
        args: [title, description, status, urgency, projectId, profileId],
      });
      if (result.rows.length === 0) throw new ValidationError("프로젝트를 찾을 수 없어요.");
      return toTask(result.rows[0]);
    },

    async updateTask(id: number, input: TaskInput): Promise<void> {
      const { title, description, status, urgency } = cleanTaskInput(input);
      const result = await db.execute({
        sql: `UPDATE tasks SET title = ?, description = ?, status = ?, urgency = ?
              WHERE id = ? AND project_id IN (${OWN_PROJECT_IDS})`,
        args: [title, description, status, urgency, id, profileId],
      });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async setTaskStatus(id: number, status: TaskStatus): Promise<void> {
      if (!isTaskStatus(status)) throw new ValidationError("진행 상태 값이 올바르지 않아요.");
      const result = await db.execute({
        sql: `UPDATE tasks SET status = ? WHERE id = ? AND project_id IN (${OWN_PROJECT_IDS})`,
        args: [status, id, profileId],
      });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async setTaskUrgency(id: number, urgency: Urgency): Promise<void> {
      if (!isUrgency(urgency)) throw new ValidationError("긴급도 값이 올바르지 않아요.");
      const result = await db.execute({
        sql: `UPDATE tasks SET urgency = ? WHERE id = ? AND project_id IN (${OWN_PROJECT_IDS})`,
        args: [urgency, id, profileId],
      });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async deleteTask(id: number): Promise<void> {
      await db.execute({
        sql: `DELETE FROM tasks WHERE id = ? AND project_id IN (${OWN_PROJECT_IDS})`,
        args: [id, profileId],
      });
    },

    /**
     * 예시 프로젝트 불러오기: 프로젝트가 하나도 없을 때만 데모 데이터를 넣는다. 넣었으면 true.
     * 버튼을 두 번 눌러도 한 번만 들어가도록, 확인과 삽입을 하나의 쓰기 묶음에서 한다:
     * 첫 문장이 "프로젝트가 없을 때만" 이 묶음의 표식을 프로필에 남기고, 나머지 문장은 그 표식이 있을 때만 실행된다.
     */
    async loadDemo(): Promise<boolean> {
      const token = crypto.randomUUID();
      const [marked] = await db.batch(
        [
          {
            sql: `UPDATE profiles SET demo_token = ?
                  WHERE id = ? AND NOT EXISTS (SELECT 1 FROM projects WHERE profile_id = ?)`,
            args: [token, profileId, profileId],
          },
          ...demoStatements(profileId, {
            sql: "EXISTS (SELECT 1 FROM profiles WHERE id = ? AND demo_token = ?)",
            args: [profileId, token],
          }),
        ],
        "write",
      );
      return marked.rowsAffected > 0;
    },

    /** 이 프로필의 프로젝트·업무를 모두 지우고 데모 데이터로 되돌린다 (npm run db:reset) */
    async resetToDemo(): Promise<void> {
      await db.batch(
        [
          { sql: `DELETE FROM tasks WHERE project_id IN (${OWN_PROJECT_IDS})`, args: [profileId] },
          { sql: "DELETE FROM projects WHERE profile_id = ?", args: [profileId] },
          ...demoStatements(profileId),
        ],
        "write",
      );
    },
  };
}

export type ProfileStore = ReturnType<typeof createProfileStore>;

export function createStore(db: Client) {
  return {
    /**
     * 테이블과 칸을 준비한다. 있는 것은 그대로 두고 없는 것만 추가한다.
     * 프로필 기능 이전의 DB에서는 projects에 profile_id 칸을 덧붙인다(기존 데이터는 주인 없는 데이터가 된다).
     */
    async prepare(): Promise<void> {
      await db.batch(TABLES, "write");
      const hasProfileColumn = async () =>
        (await db.execute("PRAGMA table_info(projects)")).rows.some((row) => row.name === "profile_id");
      if (!(await hasProfileColumn())) {
        try {
          await db.execute("ALTER TABLE projects ADD COLUMN profile_id INTEGER");
        } catch (error) {
          // 다른 서버가 동시에 먼저 추가했다면 준비가 끝난 것이다
          if (!(await hasProfileColumn())) throw error;
        }
      }
      await db.execute(PROFILE_INDEX);
    },

    /** 새 프로필을 만들고, 그 프로필 코드를 돌려준다. 코드 원문은 저장하지 않는다. */
    async createProfile(): Promise<{ profile: Profile; code: string }> {
      for (let attempt = 0; ; attempt++) {
        const code = generateProfileCode();
        const codeHash = await hashProfileCode(normalizeProfileCode(code)!);
        try {
          const result = await db.execute({
            sql: `INSERT INTO profiles (code_hash) VALUES (?) RETURNING ${PROFILE_COLUMNS}`,
            args: [codeHash],
          });
          return { profile: toProfile(result.rows[0]), code };
        } catch (error) {
          // 코드가 우연히 겹치면(사실상 일어나지 않음) 새 코드로 다시 만든다
          if (attempt >= 4 || !String(error).includes("UNIQUE")) throw error;
        }
      }
    },

    /** 입력한 프로필 코드로 프로필을 찾는다. 형식이 틀리거나 없으면 null. */
    async findProfileByCode(input: string): Promise<Profile | null> {
      const normalized = normalizeProfileCode(input);
      if (!normalized) return null;
      const result = await db.execute({
        sql: `SELECT ${PROFILE_COLUMNS} FROM profiles WHERE code_hash = ?`,
        args: [await hashProfileCode(normalized)],
      });
      return result.rows.length === 0 ? null : toProfile(result.rows[0]);
    },

    /** 닉네임을 바꾼다. 앞뒤 공백을 없애고, 비어 있으면 닉네임을 없앤다. */
    async setNickname(profileId: number, input: string): Promise<Profile> {
      const nickname = input.trim();
      if (nickname.length > NICKNAME_MAX) throw new ValidationError(`닉네임은 ${NICKNAME_MAX}자까지 입력할 수 있어요.`);
      const result = await db.execute({
        sql: `UPDATE profiles SET nickname = ? WHERE id = ? RETURNING ${PROFILE_COLUMNS}`,
        args: [nickname || null, profileId],
      });
      if (result.rows.length === 0) throw new ValidationError("프로필을 찾을 수 없어요.");
      return toProfile(result.rows[0]);
    },

    /** 주인 없는 데이터(어느 프로필에도 속하지 않은 프로젝트) 개수. 프로필 기능 이전에 만든 데이터다. */
    async countUnowned(): Promise<number> {
      const result = await db.execute("SELECT COUNT(*) AS n FROM projects WHERE profile_id IS NULL");
      return Number(result.rows[0].n);
    },

    /** 주인 없는 프로젝트(와 그 업무)를 모두 이 프로필로 옮긴다. 옮긴 프로젝트 수를 돌려준다. */
    async claimUnowned(profileId: number): Promise<number> {
      const result = await db.execute({
        sql: "UPDATE projects SET profile_id = ? WHERE profile_id IS NULL AND EXISTS (SELECT 1 FROM profiles WHERE id = ?)",
        args: [profileId, profileId],
      });
      return result.rowsAffected;
    },

    /** 프로필 하나 안에서만 동작하는 저장소 */
    forProfile(profileId: number): ProfileStore {
      return createProfileStore(db, profileId);
    },
  };
}

export type Store = ReturnType<typeof createStore>;
