"use client";

import { useEffect, useState } from "react";
import { Modal } from "./modal";
import { ProfileCodeBox } from "./profile-code-box";

/** 새 프로필을 만든 직후 한 번만 보여 주는 프로필 코드 안내 */
export function NewProfileNotice({ code }: { code: string }) {
  const [open, setOpen] = useState(true);

  // 주소의 ?new=1을 지워서, 새로고침하거나 뒤로 와도 다시 뜨지 않게 한다
  useEffect(() => {
    window.history.replaceState(null, "", "/");
  }, []);

  if (!open) return null;
  return (
    <Modal title="내 프로필이 만들어졌어요" onClose={() => setOpen(false)}>
      <div className="flex flex-col gap-4">
        <p className="text-sm text-zinc-600">
          아래 <strong>프로필 코드</strong>를 다른 기기에서 입력하면 같은 프로젝트를 볼 수 있어요. 꼭 적어 두세요.
        </p>
        <ProfileCodeBox code={code} />
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-lg bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            적어 뒀어요
          </button>
        </div>
      </div>
    </Modal>
  );
}
