import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getStore } from "@/lib/db";
import { getCurrentProfile } from "@/lib/profile-session";
import { AddTaskButton } from "@/components/add-task-button";
import { TaskItem } from "@/components/task-item";
import { ProgressBar } from "@/components/progress-bar";
import { ProjectActions } from "@/components/project-actions";
import { DueBadge } from "@/components/badges";
import { formatDueDate } from "@/lib/due-date";
import { ProjectCompletionCelebration } from "@/components/project-completion-celebration";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-zinc-500 hover:text-brand">
        ← 프로젝트 목록
      </Link>
      {/* 주소(params), 쿠키, DB는 요청 때 읽으므로 Suspense 안에서 읽는다 (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // 프로필이 없으면 시작 화면으로 보낸다
  const current = await getCurrentProfile();
  if (!current) redirect("/");
  // 숫자가 아닌 주소(예: /projects/abc)는 없는 프로젝트로 본다
  if (!/^\d+$/.test(id)) notFound();
  // 다른 프로필의 프로젝트도 없는 프로젝트로 본다
  const store = (await getStore()).forProfile(current.profile.id);
  const project = await store.getProject(Number(id));
  if (!project) notFound();

  return (
    <div className="flex flex-col gap-6">
      <section className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold text-title">{project.title}</h1>
          {project.dueDate && (
            <p className="mt-1 flex items-center gap-2 text-sm text-zinc-600">
              마감 {formatDueDate(project.dueDate)}
              <DueBadge daysLeft={project.daysLeft} imminent={project.imminent} />
            </p>
          )}
          {project.description && (
            <p className="mt-1 whitespace-pre-line break-words text-sm text-zinc-500">{project.description}</p>
          )}
        </div>
        <ProjectActions project={project} />
      </section>

      {/* 폭죽은 이 진행률 카드 안에서 터지고, 완료 문구는 퍼센트 아래 줄 오른쪽에 뜬다 */}
      <section className="relative min-w-0 rounded-xl border border-zinc-200 bg-white p-4 sm:p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-zinc-800">프로젝트 진행률</span>
          <span className="font-semibold text-zinc-900">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} />
        <div className="mt-2 flex min-h-6 items-center justify-between gap-2">
          <p className="text-xs text-zinc-500">
            {project.doneCount} / {project.taskCount}개 완료
          </p>
          <ProjectCompletionCelebration
            doneCount={project.doneCount}
            taskCount={project.taskCount}
          />
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-zinc-900">업무 목록</h2>
          <AddTaskButton projectId={project.id} />
        </div>
        {project.tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            업무를 추가해 보세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {project.tasks.map((task) => (
              <TaskItem key={task.id} task={task} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
