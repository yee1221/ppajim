"use client";

import { useActionState } from "react";
import { startNewProfileAction, type ActionResult } from "@/app/actions";
import { OpenProfileForm } from "./open-profile-form";

/** 프로필이 없는 방문자에게 보여 주는 첫 화면: 새로 시작하기 / 코드 입력하기 */
export function StartScreen() {
  const [startState, startAction, starting] = useActionState(
    async (): Promise<ActionResult | null> => startNewProfileAction(),
    null,
  );

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-6 py-6">
      <section className="text-center">
        <p className="text-xs font-semibold tracking-wider text-zinc-300">빠짐표에 오신 걸 환영해요</p>
        <h1 className="mt-2 text-2xl font-bold text-title">빠진 것 없이, 제출 전 마지막 체크</h1>
        <p className="mt-2 text-sm text-zinc-200">
          여러 과제와 프로젝트의 업무를 나눠 관리하고, 진행 상황과 긴급한 일을 한눈에 확인하세요.
        </p>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">처음이에요</h2>
        <p className="text-sm text-zinc-500">회원가입 없이 바로 내 프로필을 만들어 시작해요.</p>
        <form action={startAction}>
          <button
            type="submit"
            disabled={starting}
            className="w-full rounded-lg bg-brand px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
          >
            {starting ? "만드는 중…" : "새로 시작하기"}
          </button>
        </form>
        {startState && !startState.ok && (
          <p role="alert" className="text-sm text-brand-ink">
            {startState.error}
          </p>
        )}
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5">
        <h2 className="font-semibold text-zinc-900">다른 기기에서 쓰던 프로필이 있어요</h2>
        <p className="text-sm text-zinc-500">그 기기의 &lsquo;내 프로필&rsquo;에 있는 프로필 코드를 입력하세요.</p>
        <OpenProfileForm />
      </section>
    </div>
  );
}
