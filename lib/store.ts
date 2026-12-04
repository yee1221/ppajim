import type { Client, InStatement } from "@libsql/client";
import { DEMO_PROJECTS } from "./demo-data";
import { DESCRIPTION_MAX, TITLE_MAX } from "./limits";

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
  dueDate: string | null;
  createdAt: string;
};

export type Task = {
  id: number;
  projectId: number;
  title: string;
  description: string;
  status: TaskStatus;
  urgency: Urgency;
  dueDate: string | null;
  createdAt: string;
};

export type TaskInput = {
  title: string;
  description: string;
  status: TaskStatus;
  urgency: Urgency;
  dueDate?: string | null;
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

const TASK_COLUMNS = "id, project_id, title, description, status, urgency, due_date, created_at";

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
    dueDate: row.due_date == null ? null : String(row.due_date),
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

function dateInSeoul(daysFromToday = 0): string {
  const seoulTime = new Date(Date.now() + 9 * 60 * 60 * 1000);
  return new Date(Date.UTC(seoulTime.getUTCFullYear(), seoulTime.getUTCMonth(), seoulTime.getUTCDate() + daysFromToday))
    .toISOString()
    .slice(0, 10);
}

const SCHEMA: string[] = [
  `CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    due_date TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    project_id INTEGER NOT NULL REFERENCES projects(id),
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    status TEXT NOT NULL DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
    urgency TEXT NOT NULL DEFAULT 'normal' CHECK (urgency IN ('normal', 'important', 'urgent')),
    due_date TEXT,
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

export type ProjectInput = { title: string; description: string; dueDate?: string | null };

function cleanDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const parsed = new Date(`${value}T00:00:00Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
    Number.isNaN(parsed.getTime()) ||
    parsed.toISOString().slice(0, 10) !== value
  ) {
    throw new ValidationError("마감일 형식이 올바르지 않아요.");
  }
  return value;
}

function cleanProjectInput(input: ProjectInput): Required<ProjectInput> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new ValidationError("제목을 입력해 주세요.");
  if (title.length > TITLE_MAX) throw new ValidationError(`제목은 ${TITLE_MAX}자까지 입력할 수 있어요.`);
  if (description.length > DESCRIPTION_MAX) {
    throw new ValidationError(`설명은 ${DESCRIPTION_MAX}자까지 입력할 수 있어요.`);
  }
  return { title, description, dueDate: cleanDate(input.dueDate) };
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return (TASK_STATUSES as readonly unknown[]).includes(value);
}

function isUrgency(value: unknown): value is Urgency {
  return (URGENCIES as readonly unknown[]).includes(value);
}

function cleanTaskInput(input: TaskInput): Required<TaskInput> {
  const title = input.title.trim();
  const description = input.description.trim();
  if (!title) throw new ValidationError("업무명을 입력해 주세요.");
  if (title.length > TITLE_MAX) throw new ValidationError(`업무명은 ${TITLE_MAX}자까지 입력할 수 있어요.`);
  if (description.length > DESCRIPTION_MAX) {
    throw new ValidationError(`설명은 ${DESCRIPTION_MAX}자까지 입력할 수 있어요.`);
  }
  if (!isTaskStatus(input.status)) throw new ValidationError("진행 상태 값이 올바르지 않아요.");
  if (!isUrgency(input.urgency)) throw new ValidationError("긴급도 값이 올바르지 않아요.");
  return {
    title,
    description,
    status: input.status,
    urgency: input.urgency,
    dueDate: cleanDate(input.dueDate),
  };
}

function toProject(row: Record<string, unknown>): Project {
  return {
    id: Number(row.id),
    title: String(row.title),
    description: String(row.description),
    dueDate: row.due_date == null ? null : String(row.due_date),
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

async function ensureDueDateColumns(db: Client): Promise<void> {
  for (const table of ["projects", "tasks"] as const) {
    const columns = await db.execute(`PRAGMA table_info(${table})`);
    if (!columns.rows.some((column) => column.name === "due_date")) {
      try {
        await db.execute(`ALTER TABLE ${table} ADD COLUMN due_date TEXT`);
      } catch (error) {
        const refreshedColumns = await db.execute(`PRAGMA table_info(${table})`);
        if (!refreshedColumns.rows.some((column) => column.name === "due_date")) throw error;
      }
    }
  }
}

export function createStore(db: Client) {
  const getProjectSummaries = async (): Promise<(Project & ProjectSummary)[]> => {
    const result = await db.execute(
      `SELECT p.id, p.title, p.description, p.due_date, p.created_at,
         COUNT(t.id) AS total,
         COALESCE(SUM(t.status = 'done'), 0) AS done,
         COALESCE(SUM(t.status = 'todo'), 0) AS todo
       FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
       GROUP BY p.id
       ORDER BY p.created_at DESC, p.id DESC`,
    );
    return result.rows.map((row) => ({
      ...toProject(row),
      ...summarizeCounts({ done: Number(row.done), todo: Number(row.todo), total: Number(row.total) }),
    }));
  };

  return {
    /** 테이블이 없으면 만들고, 처음 만든 경우에만 데모 데이터를 넣는다. */
    async prepare(): Promise<void> {
      const projectsTableExists = async () =>
        (await db.execute("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'projects'"))
          .rows.length > 0;

      if (await projectsTableExists()) {
        await db.batch(SCHEMA, "write");
        await ensureDueDateColumns(db);
        return;
      }
      try {
        await db.batch([...SCHEMA, ...demoStatements()], "write");
      } catch (error) {
        // 다른 서버가 동시에 먼저 테이블과 데모를 만들었다면 이 묶음은 통째로 취소된다.
        // 테이블이 이미 있으면 준비가 끝난 것이므로 성공으로 본다.
        if (!(await projectsTableExists())) throw error;
      }
    },

    /** 모든 프로젝트·업무를 지우고 데모 데이터로 되돌린다 (npm run db:reset) */
    async resetToDemo(): Promise<void> {
      await db.batch(SCHEMA, "write");
      await ensureDueDateColumns(db);
      await db.batch(
        [
          "DELETE FROM tasks",
          "DELETE FROM projects",
          // id 번호도 1부터 다시 시작하게 한다
          "DELETE FROM sqlite_sequence WHERE name IN ('tasks', 'projects')",
          ...demoStatements(),
        ],
        "write",
      );
    },

    /** 프로젝트 목록 (최신순, 같은 시각이면 id 내림차순) */
    async listProjects(): Promise<Project[]> {
      const result = await db.execute(
        "SELECT id, title, description, due_date, created_at FROM projects ORDER BY created_at DESC, id DESC",
      );
      return result.rows.map(toProject);
    },

    async createProject(input: ProjectInput): Promise<Project> {
      const { title, description, dueDate } = cleanProjectInput(input);
      const result = await db.execute({
        sql: "INSERT INTO projects (title, description, due_date) VALUES (?, ?, ?) RETURNING id, title, description, due_date, created_at",
        args: [title, description, dueDate],
      });
      return toProject(result.rows[0]);
    },

    async updateProject(id: number, input: ProjectInput): Promise<void> {
      const { title, description, dueDate } = cleanProjectInput(input);
      const result = await db.execute({
        sql: "UPDATE projects SET title = ?, description = ?, due_date = ? WHERE id = ?",
        args: [title, description, dueDate, id],
      });
      if (result.rowsAffected === 0) throw new ValidationError("프로젝트를 찾을 수 없어요.");
    },

    /** 프로젝트와 그 업무를 한 번에 지운다. 외래키 설정과 관계없이 업무를 먼저 지운다. */
    async deleteProject(id: number): Promise<void> {
      await db.batch(
        [
          { sql: "DELETE FROM tasks WHERE project_id = ?", args: [id] },
          { sql: "DELETE FROM projects WHERE id = ?", args: [id] },
        ],
        "write",
      );
    },

    /** 프로젝트 하나와 그 업무 목록(정렬됨), 진행률, 프로젝트 상태. 없으면 null. */
    async getProject(id: number): Promise<ProjectDetail | null> {
      const [projectResult, taskResult] = await db.batch(
        [
          { sql: "SELECT id, title, description, due_date, created_at FROM projects WHERE id = ?", args: [id] },
          { sql: `SELECT ${TASK_COLUMNS} FROM tasks WHERE project_id = ? ORDER BY ${TASK_ORDER}`, args: [id] },
        ],
        "read",
      );
      if (projectResult.rows.length === 0) return null;
      const tasks = taskResult.rows.map(toTask);
      return { ...toProject(projectResult.rows[0]), tasks, ...summarize(tasks) };
    },

    async getProjectSummaries(): Promise<(Project & ProjectSummary)[]> {
      return getProjectSummaries();
    },

    async getPriorityTasks(): Promise<UrgentTask[]> {
      const cutoff = dateInSeoul(2);
      const result = await db.execute({
        sql: `SELECT ${TASK_COLUMNS.split(", ").map((column) => `t.${column}`).join(", ")}, p.title AS project_title
              FROM tasks t JOIN projects p ON p.id = t.project_id
              WHERE t.status != 'done'
                AND (t.urgency = 'urgent' OR t.due_date <= ?)
              ORDER BY CASE t.urgency WHEN 'urgent' THEN 0 ELSE 1 END,
                CASE WHEN t.due_date IS NULL THEN 1 ELSE 0 END,
                t.due_date ASC, t.created_at ASC, t.id ASC`,
        args: [cutoff],
      });
      return result.rows.map((row) => ({ ...toTask(row), projectTitle: String(row.project_title) }));
    },

    async getDeadlineProjects(): Promise<(Project & ProjectSummary)[]> {
      const cutoff = dateInSeoul(2);
      const projects = await getProjectSummaries();
      return projects.filter(
        (project) => project.status !== "done" && project.dueDate !== null && project.dueDate <= cutoff,
      );
    },

    /** 대시보드: 숫자 카드, 긴급 업무 목록, 프로젝트 카드 목록 */
    async getDashboard(): Promise<Dashboard> {
      const [projectResult, urgentResult] = await db.batch(
        [
          `SELECT p.id, p.title, p.description, p.due_date, p.created_at,
             COUNT(t.id) AS total,
             COALESCE(SUM(t.status = 'done'), 0) AS done,
             COALESCE(SUM(t.status = 'todo'), 0) AS todo
           FROM projects p LEFT JOIN tasks t ON t.project_id = p.id
           GROUP BY p.id
           ORDER BY p.created_at DESC, p.id DESC`,
          `SELECT ${TASK_COLUMNS.split(", ").map((c) => `t.${c}`).join(", ")}, p.title AS project_title
           FROM tasks t JOIN projects p ON p.id = t.project_id
           WHERE t.urgency = 'urgent' AND t.status != 'done'
           ORDER BY t.created_at ASC, t.id ASC`,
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
      const { title, description, status, urgency, dueDate } = cleanTaskInput(input);
      // 프로젝트가 있을 때만 넣는다 (외래키 설정에 기대지 않음)
      const result = await db.execute({
        sql: `INSERT INTO tasks (project_id, title, description, status, urgency, due_date)
              SELECT id, ?, ?, ?, ?, ? FROM projects WHERE id = ?
              RETURNING ${TASK_COLUMNS}`,
        args: [title, description, status, urgency, dueDate, projectId],
      });
      if (result.rows.length === 0) throw new ValidationError("프로젝트를 찾을 수 없어요.");
      return toTask(result.rows[0]);
    },

    async updateTask(id: number, input: TaskInput): Promise<void> {
      const { title, description, status, urgency, dueDate } = cleanTaskInput(input);
      const result = await db.execute({
        sql: "UPDATE tasks SET title = ?, description = ?, status = ?, urgency = ?, due_date = ? WHERE id = ?",
        args: [title, description, status, urgency, dueDate, id],
      });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async setTaskStatus(id: number, status: TaskStatus): Promise<void> {
      if (!isTaskStatus(status)) throw new ValidationError("진행 상태 값이 올바르지 않아요.");
      const result = await db.execute({ sql: "UPDATE tasks SET status = ? WHERE id = ?", args: [status, id] });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async setTaskUrgency(id: number, urgency: Urgency): Promise<void> {
      if (!isUrgency(urgency)) throw new ValidationError("긴급도 값이 올바르지 않아요.");
      const result = await db.execute({ sql: "UPDATE tasks SET urgency = ? WHERE id = ?", args: [urgency, id] });
      if (result.rowsAffected === 0) throw new ValidationError("업무를 찾을 수 없어요.");
    },

    async deleteTask(id: number): Promise<void> {
      await db.execute({ sql: "DELETE FROM tasks WHERE id = ?", args: [id] });
    },
  };
}

export type Store = ReturnType<typeof createStore>;
