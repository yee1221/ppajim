import { Suspense } from "react";
import Link from "next/link";
import { getStore } from "@/lib/db";
import { formatDueDate } from "@/lib/due-date";
import { getCurrentProfile } from "@/lib/profile-session";
import { STATUS_LABEL } from "@/lib/labels";
import { LoadDemoButton } from "@/components/load-demo-button";
import { NewProfileNotice } from "@/components/new-profile-notice";
import { NewProjectButton } from "@/components/new-project-button";
import { ProgressBar } from "@/components/progress-bar";
import { StartScreen } from "@/components/start-screen";
import { DueBadge, StatusBadge, UrgencyBadge } from "@/components/badges";

export default function HomePage({ searchParams }: PageProps<"/">) {
  // 쿠키(이 기기의 프로필), 주소, DB는 요청마다 새로 읽어야 하므로 Suspense 안에서 읽는다 (cacheComponents)
  return (
    <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
      <Home searchParams={searchParams} />
    </Suspense>
  );
}

/** 프로필이 없으면 시작 화면, 있으면 그 프로필의 대시보드 */
async function Home({ searchParams }: { searchParams: PageProps<"/">["searchParams"] }) {
  const current = await getCurrentProfile();
  if (!current) return <StartScreen />;
  const justCreated = (await searchParams).new === "1";

  return (
    <div className="flex flex-col gap-8">
      <section className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-500">프로젝트 대시보드</p>
          <h1 className="mt-1 text-2xl font-bold text-title">나의 프로젝트</h1>
          <p className="mt-1 text-sm text-zinc-500">프로젝트별 진행 상황을 한눈에 관리해 보세요.</p>
        </div>
        <NewProjectButton />
      </section>
      <Dashboard profileId={current.profile.id} />
      {justCreated && <NewProfileNotice code={current.code} />}
    </div>
  );
}

async function Dashboard({ profileId }: { profileId: number }) {
  const store = (await getStore()).forProfile(profileId);
  const { stats, priorityTasks, projects } = await store.getDashboard();

  return (
    <>
      <section className="grid grid-cols-3 gap-3">
        <StatCard label="전체 프로젝트" value={stats.projectCount} />
        <StatCard label="완료된 업무" value={stats.doneTaskCount} />
        <StatCard label="먼저 할 업무" value={stats.priorityTaskCount} highlight={stats.priorityTaskCount > 0} />
      </section>

      <section>
        <h2 className="text-lg font-semibold text-zinc-900">먼저 할 업무</h2>
        <p className="mb-3 mt-0.5 text-xs text-zinc-500">마감이 2일 안으로 다가온 프로젝트의 업무와 긴급 업무예요.</p>
        {priorityTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
            지금 급한 업무가 없어요 👍
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {priorityTasks.map((task) => (
              <li key={task.id}>
                <Link
                  href={`/projects/${task.projectId}`}
                  className="flex items-center gap-3 px-4 py-3 transition hover:bg-brand-soft/50"
                >
                  <UrgencyBadge urgency={task.urgency} />
                  <span className="min-w-0 flex-1 truncate font-medium text-zinc-900">{task.title}</span>
                  <span className="hidden shrink-0 text-xs text-zinc-500 sm:inline">{STATUS_LABEL[task.status]}</span>
                  <DueBadge daysLeft={task.daysLeft} imminent={task.imminent} />
                  <span className="max-w-[30%] shrink-0 truncate text-xs text-zinc-500">{task.projectTitle} →</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">프로젝트 목록</h2>
          <span className="text-xs text-zinc-500">총 {projects.length}개</span>
        </div>
        {projects.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-zinc-300 bg-white p-10 text-center">
            <p className="text-sm text-zinc-500">아직 프로젝트가 없어요.</p>
            <NewProjectButton />
            <LoadDemoButton />
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {projects.map((project) => (
              <li key={project.id}>
                <Link
                  href={`/projects/${project.id}`}
                  className="flex h-full flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-brand hover:bg-brand-soft/50 hover:shadow-sm"
                >
                  <div>
                    <h3 className="break-words font-semibold text-zinc-900">{project.title}</h3>
                    <p className={`mt-1 text-xs ${project.imminent ? "font-semibold text-red-600" : "text-zinc-500"}`}>
                      {project.dueDate ? `마감 ${formatDueDate(project.dueDate)}` : "마감일 없음"}
                    </p>
                    {project.description && (
                      <p className="mt-1 line-clamp-2 text-sm text-zinc-500">{project.description}</p>
                    )}
                  </div>
                  <div className="mt-auto">
                    <div className="mb-1.5 flex justify-between text-xs font-medium text-zinc-600">
                      <span>
                        {project.doneCount} / {project.taskCount}개 완료
                      </span>
                      <span>{project.progress}%</span>
                    </div>
                    <ProgressBar value={project.progress} />
                    <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
                      <span>{project.taskCount}개 업무</span>
                      <span className="flex items-center gap-1.5">
                        <DueBadge daysLeft={project.daysLeft} imminent={project.imminent} />
                        <StatusBadge status={project.status} />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function StatCard({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${highlight ? "text-brand" : "text-zinc-900"}`}>{value}</p>
    </div>
  );
}
