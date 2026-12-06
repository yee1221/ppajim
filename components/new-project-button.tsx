"use client";

import type { ReactNode } from "react";
import { useState } from "react";
import { createProjectAction } from "@/app/actions";
import { ProjectFormModal } from "./project-form-modal";

export function NewProjectButton({
  className,
  children,
  ariaLabel,
}: {
  className?: string;
  children?: ReactNode;
  ariaLabel?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-label={ariaLabel}
        onClick={() => setOpen(true)}
<<<<<<< HEAD
        className={
          className ??
          "min-h-11 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand"
        }
=======
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
>>>>>>> main
      >
        {children ?? "+ 새 프로젝트"}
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
