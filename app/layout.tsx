import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "빠짐표",
  description: "빠진 것 없이, 제출 전 마지막 체크",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-zinc-50">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between px-4 sm:px-6">
            <Link href="/" className="text-xl font-extrabold tracking-tight text-brand">
              빠짐표
            </Link>
            <span className="text-xs font-medium tracking-wide text-zinc-500">
              MY PROJECT SPACE
            </span>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <footer className="py-6 text-center text-xs text-zinc-400">
          빠짐표 · 프로젝트의 진행 과정을 기록하다.
        </footer>
      </body>
    </html>
  );
}
