import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import { getStore } from "@/lib/db";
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
  const store = await getStore();
  const projects = (await store.getProjectSummaries()).filter((project) => project.status !== "done");
  return <AppShell projects={projects}>{children}</AppShell>;
}
