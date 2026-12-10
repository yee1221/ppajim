"use client";

import { useState, useTransition } from "react";
import {
  deleteTaskAction,
  setTaskStatusAction,
  setTaskUrgencyAction,
  updateTaskAction,
  type ActionResult,
} from "@/app/actions";
import { STATUSES, STATUS_LABEL, URGENCIES, URGENCY_LABEL } from "@/lib/labels";
import type { Task, TaskStatus, Urgency } from "@/lib/store";
import { URGENCY_STYLE } from "./badges";
import { formatDueDate } from "@/lib/due-date";
import { ConfirmDialog } from "./confirm-dialog";
import { TaskFormModal } from "./task-form-modal";

const SELECT =
  "min-h-11 rounded-full border px-2 text-xs font-medium outline-none focus:ring-2 focus:ring-brand/40 disabled:opacity-60";

const STATUS_SELECT_STYLE: Record<TaskStatus, string> = {
  todo: "bg-zinc-50 text-zinc-600 border-zinc-200",
  in_progress: "bg-brand-soft text-brand-ink border-brand/30",
  done: "bg-brand-soft text-brand-ink border-brand/30",
};

/** 업무 한 줄: 완료 체크박스, 업무명·설명, 긴급도·진행 상태 드롭다운, 수정·삭제 */
export function TaskItem({ task }: { task: Task }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const close = () => setOpen(null);
  const done = task.status === "done";

  const save = (work: () => Promise<ActionResult>) =>
    startTransition(async () => {
      const result = await work();
      setError(result.ok ? null : result.error);
    });

  // 체크하면 완료, 해제하면 시작 전
  const toggleDone = () => save(() => setTaskStatusAction(task.id, done ? "todo" : "done"));

  return (
    <li
      className={`rounded-xl border border-zinc-200 bg-white px-4 py-3 transition ${pending ? "opacity-60" : ""}`}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label className="flex size-11 shrink-0 cursor-pointer items-center justify-center">
          <input
            type="checkbox"
            checked={done}
            onChange={toggleDone}
            disabled={pending}
            aria-label={`${task.title} 완료`}
            className="size-5 cursor-pointer accent-brand"
          />
        </label>
        <div className="min-w-0 flex-1 basis-40">
          <p className={`break-words font-medium ${done ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
            {task.title}
          </p>
          {task.description && <p className="break-words text-xs text-zinc-500">{task.description}</p>}
          {task.dueDate && <p className="mt-1 text-xs text-zinc-500">업무 마감 {formatDueDate(task.dueDate)}</p>}
        </div>

        <div className="ml-8 flex shrink-0 items-center gap-2 sm:ml-0">
          <select
            value={task.urgency}
            disabled={pending}
            aria-label={`${task.title} 긴급도`}
            onChange={(e) => save(() => setTaskUrgencyAction(task.id, e.target.value as Urgency))}
            className={`${SELECT} ${URGENCY_STYLE[task.urgency]}`}
          >
            {URGENCIES.map((urgency) => (
              <option key={urgency} value={urgency}>
                {URGENCY_LABEL[urgency]}
              </option>
            ))}
          </select>
          <select
            value={task.status}
            disabled={pending}
            aria-label={`${task.title} 진행 상태`}
            onChange={(e) => save(() => setTaskStatusAction(task.id, e.target.value as TaskStatus))}
            className={`${SELECT} ${STATUS_SELECT_STYLE[task.status]}`}
          >
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {STATUS_LABEL[status]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setOpen("edit")}
            aria-label={`${task.title} 수정`}
            className="min-h-11 rounded-md px-2 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
          >
            수정
          </button>
          <button
            type="button"
            onClick={() => setOpen("delete")}
            aria-label={`${task.title} 삭제`}
            className="min-h-11 rounded-md px-2 text-xs text-zinc-500 hover:bg-brand-soft hover:text-brand-ink"
          >
            삭제
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-brand-ink">
          {error}
        </p>
      )}

      {open === "edit" && (
        <TaskFormModal
          heading="업무 수정"
          action={updateTaskAction.bind(null, task.id)}
          initial={task}
          onClose={close}
        />
      )}
      {open === "delete" && (
        <ConfirmDialog
          title="업무 삭제"
          message={`'${task.title}' 업무를 삭제할까요?\n삭제한 뒤에는 되돌릴 수 없어요.`}
          onConfirm={() => deleteTaskAction(task.id)}
          onClose={close}
        />
      )}
    </li>
  );
}
