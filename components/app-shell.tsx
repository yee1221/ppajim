"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import type { ProjectSummary, Project } from "@/lib/store";
import { NewProjectButton } from "./new-project-button";

type AppShellProps = {
  projects: (Project & ProjectSummary)[];
  children: ReactNode;
  profileLink?: ReactNode;
};

const primaryLinks = [
  { href: "/", label: "대시보드", icon: "home" },
  { href: "/projects", label: "전체 프로젝트", icon: "grid" },
  { href: "/tasks/priority", label: "먼저 할 업무", icon: "spark" },
  { href: "/deadlines", label: "마감 임박", icon: "clock" },
] as const;

const statusLinks = [
  { href: "/projects/status/todo", label: "시작 전", icon: "circle" },
  { href: "/projects/status/in_progress", label: "진행 중", icon: "play" },
  { href: "/projects/status/done", label: "완료된 프로젝트", icon: "check" },
] as const;

type IconName = "home" | "grid" | "spark" | "clock" | "circle" | "play" | "check" | "folder" | "menu" | "plus" | "help";

function Icon({ name }: { name: IconName }) {
  const paths: Record<IconName, ReactNode> = {
    home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v11h14V9M9 20v-6h6v6" /></>,
    grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
    spark: <><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z" /><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z" /></>,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    circle: <circle cx="12" cy="12" r="8" />,
    play: <><circle cx="12" cy="12" r="9" /><path d="m10 8 6 4-6 4V8Z" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 2.5 2.5L16 9" /></>,
    folder: <><path d="M3 6a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6Z" /><path d="M3 9h18" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    plus: <><path d="M12 5v14M5 12h14" /></>,
    help: <><circle cx="12" cy="12" r="9" /><path d="M9.8 9a2.3 2.3 0 1 1 3.8 1.7c-1 .9-1.6 1.2-1.6 2.8M12 17h.01" /></>,
  };

  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0">
      {paths[name]}
    </svg>
  );
}

export function AppShell({ projects, children, profileLink }: AppShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const closeOnHistoryNavigation = () => setMobileOpen(false);
    window.addEventListener("popstate", closeOnHistoryNavigation);
    return () => window.removeEventListener("popstate", closeOnHistoryNavigation);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [mobileOpen]);

  const menuItemClass = (active: boolean) =>
    `flex min-h-11 w-full items-center gap-3 rounded-lg px-3 text-left text-sm font-medium transition-colors ${
      active ? "bg-[#edf3f8] text-title" : "text-zinc-600 hover:bg-zinc-100 hover:text-title"
    } ${collapsed ? "md:justify-center md:px-0" : ""}`;

  const closeMobileMenu = () => setMobileOpen(false);

  return (
    <div className="min-h-screen overflow-x-hidden bg-zinc-50">
      <header className="fixed inset-x-0 top-0 z-40 border-b border-zinc-200 bg-white/95 pt-[env(safe-area-inset-top)] backdrop-blur md:hidden">
        <div className="flex h-14 items-center justify-between gap-2 px-3">
          <button
            type="button"
            aria-label={mobileOpen ? "메뉴 닫기" : "메뉴 열기"}
            aria-expanded={mobileOpen}
            aria-controls="app-sidebar"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-100"
          >
            <Icon name="menu" />
          </button>
          <Link href="/" onClick={closeMobileMenu} className="min-w-0 flex-1 truncate text-lg font-extrabold tracking-tight text-title">
            빠짐표
          </Link>
          <NewProjectButton
            ariaLabel="+ 새 프로젝트"
            className="min-h-11 shrink-0 rounded-lg bg-title px-3 text-sm font-semibold text-white hover:bg-[#3c526b]"
          >
            <span className="sm:hidden">+ 추가</span>
            <span className="hidden sm:inline">+ 새 프로젝트</span>
          </NewProjectButton>
        </div>
      </header>

      {mobileOpen && (
        <button
          type="button"
          aria-label="메뉴 바깥을 눌러 닫기"
          onClick={closeMobileMenu}
          className="fixed inset-x-0 bottom-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-40 bg-black/35 md:hidden"
        />
      )}

      <aside
        id="app-sidebar"
        aria-label="사이드바"
        className={`fixed bottom-0 left-0 top-[calc(3.5rem+env(safe-area-inset-top))] z-50 flex w-[min(84vw,300px)] flex-col border-r border-zinc-200 bg-white transition-[width,transform] duration-200 md:top-0 md:w-[248px] md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        } ${collapsed ? "md:w-[76px]" : ""}`}
      >
        <div className={`hidden h-16 shrink-0 items-center border-b border-zinc-100 px-4 md:flex ${collapsed ? "md:justify-center md:px-2" : "justify-between"}`}>
          <Link href="/" title="대시보드" className={`truncate text-xl font-extrabold tracking-tight text-title ${collapsed ? "md:hidden" : ""}`}>
            빠짐표
          </Link>
          <button
            type="button"
            aria-label={collapsed ? "사이드바 펼치기" : "사이드바 접기"}
            aria-expanded={!collapsed}
            aria-controls="app-sidebar"
            onClick={() => setCollapsed((value) => !value)}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-zinc-600 hover:bg-zinc-100 hover:text-title"
          >
            <Icon name="menu" />
          </button>
        </div>

        <div className={`shrink-0 p-3 ${collapsed ? "md:px-2" : ""}`}>
          <NewProjectButton
            className={`flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-title px-3 text-sm font-semibold text-white transition-colors hover:bg-[#3c526b] ${
              collapsed ? "md:px-0" : ""
            }`}
          >
            <Icon name="plus" />
            <span className={collapsed ? "md:hidden" : ""}>새 프로젝트 추가</span>
          </NewProjectButton>
        </div>

        <nav aria-label="주요 메뉴" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3">
          <div className="space-y-1 border-b border-zinc-100 pb-3">
            {primaryLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={closeMobileMenu}
                className={menuItemClass(pathname === item.href)}
              >
                <Icon name={item.icon} />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="space-y-1 border-b border-zinc-100 py-3">
            <p className={`px-3 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 ${collapsed ? "md:hidden" : ""}`}>
              프로젝트 상태
            </p>
            {statusLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                title={collapsed ? item.label : undefined}
                aria-label={item.label}
                aria-current={pathname === item.href ? "page" : undefined}
                onClick={closeMobileMenu}
                className={menuItemClass(pathname === item.href)}
              >
                <Icon name={item.icon} />
                <span className={collapsed ? "md:hidden" : ""}>{item.label}</span>
              </Link>
            ))}
          </div>

          <div className="space-y-1 py-3">
            <p className={`px-3 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 ${collapsed ? "md:hidden" : ""}`}>
              나의 프로젝트
            </p>
            {projects.length === 0 ? (
              <p className={`px-3 py-2 text-xs text-zinc-400 ${collapsed ? "md:hidden" : ""}`}>미완료 프로젝트가 없어요.</p>
            ) : (
              projects.map((project) => (
                <Link
                  key={project.id}
                  href={`/projects/${project.id}`}
                  title={project.title}
                  aria-label={project.title}
                  aria-current={pathname === `/projects/${project.id}` ? "page" : undefined}
                  onClick={closeMobileMenu}
                  className={menuItemClass(pathname === `/projects/${project.id}`)}
                >
                  <Icon name="folder" />
                  <span className={`min-w-0 truncate ${collapsed ? "md:hidden" : ""}`}>{project.title}</span>
                </Link>
              ))
            )}
          </div>
        </nav>

        <div className="shrink-0 border-t border-zinc-100 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className={collapsed ? "md:hidden" : ""} onClick={closeMobileMenu}>
            {profileLink}
          </div>
          <Link
            href="/help"
            title={collapsed ? "서비스 이용 안내" : undefined}
            aria-label="서비스 이용 안내"
            aria-current={pathname === "/help" ? "page" : undefined}
            onClick={closeMobileMenu}
            className={menuItemClass(pathname === "/help")}
          >
            <Icon name="help" />
            <span className={collapsed ? "md:hidden" : ""}>서비스 이용 안내</span>
          </Link>
        </div>
      </aside>

      <div className={`transition-[padding] duration-200 ${collapsed ? "md:pl-[76px]" : "md:pl-[248px]"}`}>
        <main className="mx-auto min-h-[calc(100vh-3.5rem)] w-full max-w-[1440px] px-4 pb-8 pt-[calc(3.5rem+env(safe-area-inset-top)+1.5rem)] sm:px-6 md:min-h-screen md:px-8 md:py-8">
          {children}
        </main>
        <footer className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-xs text-zinc-400 md:py-6">
          빠짐표 · 프로젝트의 진행 과정을 기록하다.
        </footer>
      </div>
    </div>
  );
}
