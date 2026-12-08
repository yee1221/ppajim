"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

type ModalProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

/** 화면 위에 뜨는 입력창. [취소] 또는 Esc로 닫는다. 바깥 클릭으로는 닫지 않아 입력한 내용이 실수로 사라지지 않는다. */
export function Modal({ title, onClose, children }: ModalProps) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // 브라우저에서만 body 바로 아래에 그린다. 모바일 상단 바(backdrop-blur) 안에서 열면 창이 바 안에 갇히기 때문이다.
  const inBrowser = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  );
  if (!inBrowser) return null;

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[calc(100dvh-env(safe-area-inset-top))] w-full overflow-y-auto rounded-t-2xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-xl sm:max-h-[calc(100dvh-2rem)] sm:max-w-md sm:rounded-2xl sm:p-6"
      >
        <h2 className="mb-4 text-lg font-bold text-zinc-900">{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  );
}

const noSubscribe = () => () => {};
