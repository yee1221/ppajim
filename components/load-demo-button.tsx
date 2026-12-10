"use client";

import { useActionState } from "react";
import { loadDemoAction, type ActionResult } from "@/app/actions";

/** 빈 대시보드에서 데모 데이터를 내 프로필에 넣는 버튼 */
export function LoadDemoButton() {
  const [state, action, pending] = useActionState(
    async (): Promise<ActionResult | null> => loadDemoAction(),
    null,
  );

  return (
    <form action={action} className="flex flex-col items-center gap-2">
      <button
        type="submit"
        disabled={pending}
        className="text-sm font-medium text-zinc-500 underline underline-offset-4 hover:text-brand-ink disabled:opacity-60"
      >
        {pending ? "불러오는 중…" : "예시 프로젝트 불러오기"}
      </button>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-brand-ink">
          {state.error}
        </p>
      )}
    </form>
  );
}
