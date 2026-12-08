import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import Link from "next/link";
import { HeaderProfileLink, HeaderTagline } from "@/components/header-profile-link";
import "./globals.css";

export const metadata: Metadata = {
  title: "빠짐표",
  description: "빠진 것 없이, 제출 전 마지막 체크",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className="h-full antialiased">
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
      </body>
    </html>
  );
}

async function AppLayout({ children }: { children: ReactNode }) {
  const current = await getCurrentProfile();
  // 프로필이 없으면(시작 화면) 쓸 수 있는 메뉴가 없으니 사이드바 없이 보여 준다
  if (!current) return <StartLayout>{children}</StartLayout>;
  const projects = current
    ? (await (await getStore()).forProfile(current.profile.id).getDashboard()).projects.filter(
        (project) => project.status !== "done",
      )
    : [];
  return (
    <AppShell projects={projects} profileLink={<HeaderProfileLink />}>
      {children}
    </AppShell>
  );
}

function StartLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-zinc-200 bg-white">
        <div className="mx-auto flex h-14 w-full max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="text-xl font-extrabold tracking-tight text-title">
            빠짐표
          </Link>
          <HeaderTagline />
        </div>
      </header>
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <footer className="py-6 text-center text-xs text-zinc-400">빠짐표 · 프로젝트의 진행 과정을 기록하다.</footer>
    </div>
  );
}
