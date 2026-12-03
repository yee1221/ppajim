"use client"; // 오류 화면은 클라이언트 컴포넌트여야 한다

import { useEffect } from "react";
import Link from "next/link";

/** DB 접속 실패 등으로 화면을 그리지 못했을 때. 비밀 값이나 오류 원문은 보여 주지 않는다. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-10 text-center">
      <p className="text-lg font-semibold text-zinc-900">데이터를 불러오지 못했어요</p>
      <p className="mt-1 text-sm text-zinc-500">
        인터넷 연결을 확인하고 다시 시도해 주세요. 계속되면 DB 접속 정보(환경변수)를 확인해 주세요.
      </p>
      <div className="mt-5 flex justify-center gap-2">
        <button
          type="button"
          onClick={() => retry()}
          className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
        >
          다시 시도
        </button>
        <Link
          href="/"
          className="rounded-lg px-4 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100"
        >
          대시보드로
        </Link>
      </div>
    </div>
  );
}
