"use client";

import { useActionState } from "react";
import { openProfileAction, type ActionResult } from "@/app/actions";

/** 프로필 코드를 입력해 그 프로필을 이 기기에서 연다 */
export function OpenProfileForm() {
  const [state, action, pending] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => openProfileAction(formData),
    null,
  );

  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm font-medium text-zinc-700">
        프로필 코드
        <input
          name="code"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          placeholder="예: K7QM-2XPA-9RTF"
          className="rounded-lg border border-zinc-300 px-3 py-2 font-mono font-normal uppercase tracking-wider text-zinc-900 outline-none placeholder:font-sans placeholder:normal-case placeholder:tracking-normal focus:border-brand"
        />
      </label>
      {state && !state.ok && (
        <p role="alert" className="text-sm text-brand">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand disabled:opacity-60"
      >
        {pending ? "여는 중…" : "열기"}
      </button>
    </form>
  );
}
