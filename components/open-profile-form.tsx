"use client";

import { useActionState, useRef, useState, useTransition } from "react";
import { checkProfileCodeAction, openProfileAction, type ActionResult } from "@/app/actions";
import { ConfirmDialog } from "./confirm-dialog";

type OpenProfileFormProps = {
  /** 이미 프로필이 열린 기기에서는 전환 전에 한 번 더 묻는다 */
  confirmSwitch?: boolean;
};

/** 프로필 코드를 입력해 그 프로필을 이 기기에서 연다 */
export function OpenProfileForm({ confirmSwitch = false }: OpenProfileFormProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [checking, startCheck] = useTransition();
  const [state, action, opening] = useActionState(
    async (_prev: ActionResult | null, formData: FormData) => openProfileAction(formData),
    null,
  );
  const pending = opening || checking;
  const error = checkError ?? (state && !state.ok ? state.error : null);

  return (
    <>
      <form
        ref={formRef}
        action={action}
        onSubmit={(event) => {
          setCheckError(null);
          if (!confirmSwitch) return;
          // 이미 프로필이 열린 기기: 먼저 코드를 확인하고, 열 수 있을 때만 확인 창을 띄운다
          event.preventDefault();
          const formData = new FormData(event.currentTarget);
          startCheck(async () => {
            const result = await checkProfileCodeAction(formData);
            if (result.ok) setConfirming(true);
            else setCheckError(result.error);
          });
        }}
        className="flex flex-col gap-2"
      >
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
        {error && (
          <p role="alert" className="text-sm text-brand-ink">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand-ink disabled:opacity-60"
        >
          {checking ? "확인 중…" : pending ? "여는 중…" : "열기"}
        </button>
      </form>
      {confirming && (
        <ConfirmDialog
          title="다른 프로필 열기"
          message={"지금 프로필 코드를 적어 두지 않으면 지금 프로필로 돌아올 수 없어요.\n지금 프로필의 데이터는 지워지지 않고 그대로 남아요."}
          confirmLabel="열기"
          pendingLabel="여는 중…"
          danger={false}
          onConfirm={() => openProfileAction(new FormData(formRef.current!))}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
