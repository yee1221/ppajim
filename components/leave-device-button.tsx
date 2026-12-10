"use client";

import { useState } from "react";
import { leaveDeviceAction } from "@/app/actions";
import { ConfirmDialog } from "./confirm-dialog";

/** 이 기기에서 나가기: 연결만 끊고 시작 화면으로 돌아간다 */
export function LeaveDeviceButton() {
  const [confirming, setConfirming] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className="self-start rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-semibold text-zinc-800 hover:border-brand-dark hover:text-brand-ink"
      >
        이 기기에서 나가기
      </button>
      {confirming && (
        <ConfirmDialog
          title="이 기기에서 나가기"
          message={"프로필 코드를 적어 두셨나요?\n나가도 프로필과 데이터는 지워지지 않아요. 코드를 입력하면 다시 열 수 있어요."}
          confirmLabel="나가기"
          pendingLabel="나가는 중…"
          onConfirm={leaveDeviceAction}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
