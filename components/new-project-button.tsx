"use client";

import { useState } from "react";
import { createProjectAction } from "@/app/actions";
import { ProjectFormModal } from "./project-form-modal";

export function NewProjectButton() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand"
      >
        + 새 프로젝트
      </button>
      {open && (
        <ProjectFormModal
          heading="새 프로젝트"
          action={createProjectAction}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
