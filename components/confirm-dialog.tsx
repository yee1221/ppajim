"use client";

import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/actions";
import { Modal } from "./modal";

type ConfirmDialogProps = {
  title: string;
  message: string;
  confirmLabel?: string;
  pendingLabel?: string;
  /** false면 확인 버튼을 빨간색(삭제) 대신 기본 색으로 보여 준다 */
  danger?: boolean;
  onConfirm: () => Promise<ActionResult>;
  onClose: () => void;
};

/** 되돌리기 어려운 동작(삭제, 프로필 전환 등) 전 확인 창. 실패하면 닫히지 않고 오류를 보여 준다. */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "삭제",
  pendingLabel = "삭제 중…",
  danger = true,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const confirm = () =>
    startTransition(async () => {
      const result = await onConfirm();
      if (result.ok) onClose();
      else setError(result.error);
    });

  return (
    <Modal title={title} onClose={onClose}>
      <p className="whitespace-pre-line text-sm text-zinc-600">{message}</p>
      {error && (
        <p role="alert" className="mt-3 text-sm text-brand">
          {error}
        </p>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
        >
          취소
        </button>
        <button
          type="button"
          onClick={confirm}
          disabled={pending}
          autoFocus
<<<<<<< HEAD
          className="min-h-11 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60"
=======
          className={`rounded-lg px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 ${
            danger ? "bg-red-600 hover:bg-red-700" : "bg-brand hover:bg-brand-dark"
          }`}
>>>>>>> main
        >
          {pending ? pendingLabel : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
