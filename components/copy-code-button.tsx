"use client";

import { useState } from "react";

/** 프로필 코드를 클립보드에 복사한다. 복사할 수 없는 브라우저에서는 코드 글자를 선택해 둔다. */
export function CopyCodeButton({ code, codeElementId }: { code: string; codeElementId: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const element = document.getElementById(codeElementId);
      if (element) window.getSelection()?.selectAllChildren(element);
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="shrink-0 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 text-sm font-semibold text-zinc-800 hover:border-brand hover:text-brand-ink"
    >
      {copied ? "복사했어요" : "복사"}
    </button>
  );
}
