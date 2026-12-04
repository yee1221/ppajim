import { Suspense } from "react";
import { ProjectGrid } from "@/components/project-grid";
import { getStore } from "@/lib/db";

export default function ProjectsPage() {
  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">전체 프로젝트</h1>
        <p className="mt-1 text-sm text-zinc-500">진행 상태와 관계없이 모든 프로젝트를 확인할 수 있어요.</p>
      </header>
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <AllProjects />
      </Suspense>
    </div>
  );
}

async function AllProjects() {
  const projects = await (await getStore()).getProjectSummaries();
  return <ProjectGrid projects={projects} />;
}
