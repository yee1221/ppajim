import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { ProjectGrid } from "@/components/project-grid";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import { TASK_STATUSES, type ProjectStatus } from "@/lib/store";

const STATUS_TITLES: Record<ProjectStatus, string> = {
  todo: "시작 전 프로젝트",
  in_progress: "진행 중 프로젝트",
  done: "완료된 프로젝트",
};

export default function ProjectStatusPage({ params }: { params: Promise<{ status: string }> }) {
  return (
    <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
      <StatusProjects params={params} />
    </Suspense>
  );
}

async function StatusProjects({ params }: { params: Promise<{ status: string }> }) {
  const { status } = await params;
  const projectStatus = TASK_STATUSES.find((candidate) => candidate === status);
  if (!projectStatus) notFound();
  const current = await getCurrentProfile();
  if (!current) redirect("/");
  const projects = (await (await getStore()).forProfile(current.profile.id).getProjectSummaries()).filter(
    (project) => project.status === projectStatus,
  );

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-2xl font-bold text-title">{STATUS_TITLES[projectStatus]}</h1>
        <p className="mt-1 text-sm text-zinc-500">업무 진행 상태를 기준으로 자동 분류한 프로젝트예요.</p>
      </header>
      <ProjectGrid projects={projects} />
    </div>
  );
}
