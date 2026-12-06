"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions";
import { DESCRIPTION_MAX, TITLE_MAX } from "@/lib/limits";
import { DueDatePicker } from "./due-date-picker";
import { Modal } from "./modal";

type ProjectFormModalProps = {
  heading: string;
  action: (formData: FormData) => Promise<ActionResult>;
  initial?: { title: string; description: string; dueDate: string | null };
  onClose: () => void;
};

/** 프로젝트 추가·수정에 함께 쓰는 입력창. 저장에 성공해야만 닫힌다. */
export function ProjectFormModal({ heading, action, initial, onClose }: ProjectFormModalProps) {
  const [state, formAction, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => {
      const result = await action(formData);
      if (result.ok) onClose();
      return result;
    },
    null,
  );

  return (
    <Modal title={heading} onClose={onClose}>
      <form action={formAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          제목
          <input
            name="title"
            defaultValue={initial?.title}
            maxLength={TITLE_MAX}
            autoFocus
            placeholder="예: 웹앱 기획서비스"
            className="min-h-11 rounded-lg border border-zinc-300 px-3 py-2 font-normal text-zinc-900 outline-none focus:border-brand"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          설명 <span className="sr-only">(선택)</span>
          <textarea
            name="description"
            defaultValue={initial?.description}
            maxLength={DESCRIPTION_MAX}
            rows={3}
            placeholder="선택 사항이에요"
            className="min-h-11 resize-none rounded-lg border border-zinc-300 px-3 py-2 font-normal text-zinc-900 outline-none focus:border-brand"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
          마감일 <span className="font-normal text-zinc-400">(선택)</span>
          <input
            name="dueDate"
            type="date"
            defaultValue={initial?.dueDate ?? ""}
            className="min-h-11 rounded-lg border border-zinc-300 px-3 py-2 font-normal text-zinc-900 outline-none focus:border-brand"
          />
        </label>

        <DueDatePicker name="dueDate" defaultValue={initial?.dueDate ?? null} />

        {state && !state.ok && (
          <p role="alert" className="text-sm text-brand">
            {state.error}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-11 rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
          >
            취소
          </button>
          <button
            type="submit"
            disabled={pending}
            className="min-h-11 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {pending ? "저장 중…" : "저장"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
