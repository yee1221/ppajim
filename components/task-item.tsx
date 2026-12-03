"use client";

import { useState } from "react";
import { deleteTaskAction, updateTaskAction } from "@/app/actions";
import type { Task } from "@/lib/store";
import { StatusBadge, UrgencyBadge } from "./badges";
import { ConfirmDialog } from "./confirm-dialog";
import { TaskFormModal } from "./task-form-modal";

/** 업무 한 줄: 업무명·설명, 긴급도, 진행 상태, 수정·삭제 */
export function TaskItem({ task }: { task: Task }) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);
  const done = task.status === "done";

  return (
    <li className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3">
      <div className="min-w-0 flex-1">
        <p className={`break-words font-medium ${done ? "text-zinc-400 line-through" : "text-zinc-900"}`}>
          {task.title}
        </p>
        {task.description && <p className="truncate text-xs text-zinc-500">{task.description}</p>}
      </div>
      <UrgencyBadge urgency={task.urgency} />
      <StatusBadge status={task.status} />
      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          onClick={() => setOpen("edit")}
          aria-label={`${task.title} 수정`}
          className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-800"
        >
          수정
        </button>
        <button
          type="button"
          onClick={() => setOpen("delete")}
          aria-label={`${task.title} 삭제`}
          className="rounded-md px-2 py-1 text-xs text-zinc-500 hover:bg-red-50 hover:text-red-600"
        >
          삭제
        </button>
      </div>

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
