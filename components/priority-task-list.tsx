import Link from "next/link";
import { formatDueDate } from "@/lib/due-date";
import { STATUS_LABEL } from "@/lib/labels";
import type { PriorityTask } from "@/lib/store";
import { DueBadge, UrgencyBadge } from "./badges";

/** 먼저 할 업무 목록 (대시보드와 /tasks/priority 가 함께 쓴다) */
export function PriorityTaskList({ tasks }: { tasks: PriorityTask[] }) {
  if (tasks.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
        지금 급한 업무가 없어요 👍
      </p>
    );
  }

  return (
    <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
      {tasks.map((task) => (
        <li key={task.id}>
          <Link
            href={`/projects/${task.projectId}`}
            className="flex min-w-0 flex-col gap-2 px-4 py-3 transition hover:bg-brand-soft/50 sm:flex-row sm:items-center sm:gap-3"
          >
            <div className="flex min-w-0 items-center gap-2">
              <UrgencyBadge urgency={task.urgency} />
              <span className="min-w-0 flex-1 break-words font-medium text-zinc-900">{task.title}</span>
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 sm:ml-auto sm:justify-end">
              {task.projectDueDate && <span>프로젝트 마감 {formatDueDate(task.projectDueDate)}</span>}
              {task.dueDate && <span>업무 마감 {formatDueDate(task.dueDate)}</span>}
              <DueBadge daysLeft={task.daysLeft} imminent={task.imminent} />
              <span>{STATUS_LABEL[task.status]}</span>
              <span className="max-w-full break-words">{task.projectTitle} →</span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
