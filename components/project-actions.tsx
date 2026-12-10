"use client";

import { useState } from "react";
import { deleteProjectAction, updateProjectAction } from "@/app/actions";
import { ConfirmDialog } from "./confirm-dialog";
import { ProjectFormModal } from "./project-form-modal";

type ProjectActionsProps = {
  project: { id: number; title: string; description: string; dueDate: string | null; taskCount: number };
};

/** 프로젝트 상세 화면의 [수정]·[삭제] 버튼 */
export function ProjectActions({ project }: ProjectActionsProps) {
  const [open, setOpen] = useState<"edit" | "delete" | null>(null);
  const close = () => setOpen(null);

  return (
    <div className="flex shrink-0 gap-2">
      <button
        type="button"
        onClick={() => setOpen("edit")}
        className="min-h-11 rounded-lg border border-zinc-300 bg-white px-3 text-sm font-medium text-zinc-700 hover:border-brand hover:text-brand-ink"
      >
        수정
      </button>
      <button
        type="button"
        onClick={() => setOpen("delete")}
        className="min-h-11 rounded-lg px-3 text-sm font-medium text-zinc-500 hover:bg-brand-soft hover:text-brand-ink"
      >
        삭제
      </button>

      {open === "edit" && (
        <ProjectFormModal
          heading="프로젝트 수정"
          action={updateProjectAction.bind(null, project.id)}
          initial={{ title: project.title, description: project.description, dueDate: project.dueDate }}
          onClose={close}
        />
      )}
      {open === "delete" && (
        <ConfirmDialog
          title="프로젝트 삭제"
          message={`'${project.title}' 프로젝트와 업무 ${project.taskCount}개가 모두 삭제됩니다.\n삭제한 뒤에는 되돌릴 수 없어요.`}
          onConfirm={() => deleteProjectAction(project.id)}
          onClose={close}
        />
      )}
    </div>
  );
}
