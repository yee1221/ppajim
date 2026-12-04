import { Suspense } from "react";
import Link from "next/link";
import { getStore } from "@/lib/db";
import { STATUS_LABEL } from "@/lib/labels";
import { NewProjectButton } from "@/components/new-project-button";
import { ProjectGrid } from "@/components/project-grid";
import { UrgencyBadge } from "@/components/badges";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <p className="text-xs font-semibold tracking-wider text-zinc-500">프로젝트 대시보드</p>
          <h1 className="mt-1 text-2xl font-bold text-title">나의 프로젝트</h1>
          <p className="mt-1 break-words text-sm text-zinc-500">프로젝트별 진행 상황을 한눈에 관리해 보세요.</p>
        </div>
        <div className="hidden sm:block">
          <NewProjectButton />
        </div>
      </section>

      {/* DB는 요청마다 새로 읽어야 하므로 Suspense 안에서 읽는다 (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <Dashboard />
      </Suspense>
    </div>
  );
}

async function Dashboard() {
  const store = await getStore();
  const { stats, urgentTasks, projects } = await store.getDashboard();

  return (
    <>
      <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-3">
        <StatCard label="전체 프로젝트" value={stats.projectCount} />
        <StatCard label="완료된 업무" value={stats.doneTaskCount} />
        <StatCard label="긴급 업무" value={stats.urgentTaskCount} highlight={stats.urgentTaskCount > 0} />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-900">긴급 업무</h2>
        {urgentTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-6 text-center text-sm text-zinc-500">
            긴급한 업무가 없어요 👍
          </p>
        ) : (
          <ul className="divide-y divide-zinc-100 overflow-hidden rounded-xl border border-zinc-200 bg-white">
            {urgentTasks.map((task) => (
              <li key={task.id}>
                <Link
                  href={`/projects/${task.projectId}`}
                  className="flex min-w-0 flex-col gap-2 px-4 py-3 transition hover:bg-brand-soft/50 sm:flex-row sm:items-center sm:gap-3"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <UrgencyBadge urgency={task.urgency} />
                    <span className="min-w-0 flex-1 break-words font-medium text-zinc-900">{task.title}</span>
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 sm:ml-auto sm:justify-end">
                    {task.dueDate && <span>마감 {task.dueDate}</span>}
                    <span>{STATUS_LABEL[task.status]}</span>
                    <span className="max-w-full break-words">{task.projectTitle} →</span>
                  </div>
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
          </div>
        ) : (
          <ProjectGrid projects={projects} />
        )}
      </section>
    </>
  );
}

function StatCard({ label, value, highlight = false }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className="min-w-0 rounded-xl border border-zinc-200 bg-white p-4">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${highlight ? "text-brand" : "text-zinc-900"}`}>{value}</p>
    </div>
  );
}
