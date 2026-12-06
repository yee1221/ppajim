"use client";

import { useActionState } from "react";
import type { ActionResult } from "@/app/actions";
import { STATUSES, STATUS_LABEL, URGENCIES, URGENCY_LABEL } from "@/lib/labels";
import { DESCRIPTION_MAX, TITLE_MAX } from "@/lib/limits";
import type { TaskInput } from "@/lib/store";
import { Modal } from "./modal";

type TaskFormModalProps = {
  heading: string;
  action: (formData: FormData) => Promise<ActionResult>;
  initial?: TaskInput;
  onClose: () => void;
};

const FIELD =
  "min-h-11 rounded-lg border border-zinc-300 px-3 py-2 font-normal text-zinc-900 outline-none focus:border-brand";
const LABEL = "flex flex-col gap-1 text-sm font-medium text-zinc-700";

/** 업무 추가·수정 입력창. 새 업무는 시작 전 / 일반이 기본값이다. */
export function TaskFormModal({ heading, action, initial, onClose }: TaskFormModalProps) {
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
        <label className={LABEL}>
          업무명
          <input
            name="title"
            defaultValue={initial?.title}
            maxLength={TITLE_MAX}
            autoFocus
            placeholder="예: 화면 스케치"
            className={FIELD}
          />
        </label>
        <label className={LABEL}>
          설명
          <textarea
            name="description"
            defaultValue={initial?.description}
            maxLength={DESCRIPTION_MAX}
            rows={3}
            placeholder="선택 사항이에요"
            className={`resize-none ${FIELD}`}
          />
        </label>
        <label className={LABEL}>
          마감일 <span className="font-normal text-zinc-400">(선택)</span>
          <input
            name="dueDate"
            type="date"
            defaultValue={initial?.dueDate ?? ""}
            className={`min-h-11 ${FIELD}`}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={LABEL}>
            진행 상태
            <select name="status" defaultValue={initial?.status ?? "todo"} className={`bg-white ${FIELD}`}>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {STATUS_LABEL[status]}
                </option>
              ))}
            </select>
          </label>
          <label className={LABEL}>
            긴급도
            <select name="urgency" defaultValue={initial?.urgency ?? "normal"} className={`bg-white ${FIELD}`}>
              {URGENCIES.map((urgency) => (
                <option key={urgency} value={urgency}>
                  {URGENCY_LABEL[urgency]}
                </option>
              ))}
            </select>
          </label>
        </div>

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
