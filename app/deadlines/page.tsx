import { Suspense } from "react";
import { ProjectGrid } from "@/components/project-grid";
import { getStore } from "@/lib/db";

export default function DeadlinesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">마감 임박</h1>
        <p className="mt-1 text-sm text-zinc-500">마감일까지 2일 이하로 남았거나 마감일이 지난 미완료 프로젝트예요.</p>
      </header>
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <DeadlineProjects />
      </Suspense>
    </div>
  );
}

async function DeadlineProjects() {
  const projects = await (await getStore()).getDeadlineProjects();
  return <ProjectGrid projects={projects} />;
}
