"use client";

import { useState } from "react";
import { createTaskAction } from "@/app/actions";
import { TaskFormModal } from "./task-form-modal";

export function AddTaskButton({ projectId }: { projectId: number }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand-ink"
      >
        + 업무 추가
      </button>
      {open && (
        <TaskFormModal
          heading="업무 추가"
          action={createTaskAction.bind(null, projectId)}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
