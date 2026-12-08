import { Suspense } from "react";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import { LoadDemoButton } from "@/components/load-demo-button";
import { NewProfileNotice } from "@/components/new-profile-notice";
import { NewProjectButton } from "@/components/new-project-button";
import { ProjectGrid } from "@/components/project-grid";
import { StartScreen } from "@/components/start-screen";
import { PriorityTaskList } from "@/components/priority-task-list";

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
      <section className="grid grid-cols-1 gap-3 min-[360px]:grid-cols-3">
        <StatCard label="전체 프로젝트" value={stats.projectCount} />
        <StatCard label="완료된 업무" value={stats.doneTaskCount} />
        <StatCard label="먼저 할 업무" value={stats.priorityTaskCount} highlight={stats.priorityTaskCount > 0} />
      </section>

      <section>
        <h2 className="text-lg font-semibold text-zinc-900">먼저 할 업무</h2>
        <p className="mb-3 mt-0.5 text-xs text-zinc-500">마감이 2일 안으로 다가온 프로젝트의 업무와 긴급 업무예요.</p>
        <PriorityTaskList tasks={priorityTasks} />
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
