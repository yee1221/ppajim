"use client";

import { useActionState } from "react";
import { setNicknameAction, type ActionResult } from "@/app/actions";
import { NICKNAME_MAX } from "@/lib/limits";

/** 내 프로필의 닉네임 입력 (선택 사항) */
export function NicknameForm({ nickname }: { nickname: string | null }) {
  const [state, action, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => setNicknameAction(formData),
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        닉네임 <span className="sr-only">(선택)</span>
        <div className="flex gap-2">
          <input
            name="nickname"
            defaultValue={nickname ?? ""}
            maxLength={NICKNAME_MAX}
            placeholder="선택 사항이에요"
            className="min-w-0 flex-1 rounded-lg border border-zinc-300 px-3 py-2 font-normal text-zinc-900 outline-none focus:border-brand"
          />
          <button
            type="submit"
            disabled={pending}
            className="shrink-0 rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {pending ? "저장 중…" : "저장"}
          </button>
        </div>
      </label>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-brand-ink">
          {state.error}
        </p>
      )}
      {state?.ok && !pending && <p className="text-sm text-zinc-500">저장했어요.</p>}
    </form>
  );
}
