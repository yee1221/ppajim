import type { Metadata } from "next";
<<<<<<< HEAD
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getStore } from "@/lib/db";
=======
import { Suspense } from "react";
import Link from "next/link";
import { HeaderProfileLink, HeaderTagline } from "@/components/header-profile-link";
>>>>>>> main
import "./globals.css";

export const metadata: Metadata = {
  title: "빠짐표",
  description: "빠진 것 없이, 제출 전 마지막 체크",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
<<<<<<< HEAD
      <body className="min-h-full bg-zinc-50">
        <Suspense
          fallback={
            <div className="min-h-screen bg-zinc-50 px-4 pt-20 text-sm text-zinc-400 sm:px-6 md:pl-[264px] md:pt-8">
              불러오는 중…
            </div>
          }
        >
          <AppLayout>{children}</AppLayout>
        </Suspense>
=======
      <body className="min-h-full flex flex-col bg-zinc-50">
        <header className="border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
            <Link href="/" className="text-xl font-extrabold tracking-tight text-title">
              빠짐표
            </Link>
            {/* 이 기기의 프로필(쿠키)은 요청 때 읽으므로 Suspense 안에서 읽는다 */}
            <Suspense fallback={<HeaderTagline />}>
              <HeaderProfileLink />
            </Suspense>
          </div>
        </header>
        <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">
          {children}
        </main>
        <footer className="py-6 text-center text-xs text-zinc-400">
          빠짐표 · 프로젝트의 진행 과정을 기록하다.
        </footer>
>>>>>>> main
      </body>
    </html>
  );
}

async function AppLayout({ children }: { children: ReactNode }) {
  const store = await getStore();
  const projects = (await store.getProjectSummaries()).filter((project) => project.status !== "done");
  return <AppShell projects={projects}>{children}</AppShell>;
}
