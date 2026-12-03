import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getStore } from "@/lib/db";
import { StatusBadge, UrgencyBadge } from "@/components/badges";
import { ProgressBar } from "@/components/progress-bar";
import { ProjectActions } from "@/components/project-actions";

export default function ProjectPage({ params }: PageProps<"/projects/[id]">) {
  return (
    <div className="flex flex-col gap-6">
      <Link href="/" className="text-sm text-zinc-500 hover:text-brand">
        ← 프로젝트 목록
      </Link>
      {/* 주소(params)와 DB는 요청 때 읽으므로 Suspense 안에서 읽는다 (cacheComponents) */}
      <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
        <ProjectDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProjectDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  // 숫자가 아닌 주소(예: /projects/abc)는 없는 프로젝트로 본다
  if (!/^\d+$/.test(id)) notFound();
  const store = await getStore();
  const project = await store.getProject(Number(id));
  if (!project) notFound();

  return (
    <>
      <section className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-2xl font-bold text-zinc-900">{project.title}</h1>
          {project.description && (
            <p className="mt-1 whitespace-pre-line break-words text-sm text-zinc-500">{project.description}</p>
          )}
        </div>
        <ProjectActions project={project} />
      </section>

      <section className="rounded-xl border border-zinc-200 bg-white p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold text-zinc-800">프로젝트 진행률</span>
          <span className="font-semibold text-zinc-900">{project.progress}%</span>
        </div>
        <ProgressBar value={project.progress} />
        <p className="mt-2 text-xs text-zinc-500">
          {project.doneCount} / {project.taskCount}개 완료
        </p>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-900">세부 업무</h2>
        {project.tasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
            업무를 추가해 보세요.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {project.tasks.map((task) => (
              <li
                key={task.id}
                className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p
                    className={`font-medium ${task.status === "done" ? "text-zinc-400 line-through" : "text-zinc-900"}`}
                  >
                    {task.title}
                  </p>
                  {task.description && (
                    <p className="truncate text-xs text-zinc-500">{task.description}</p>
                  )}
                </div>
                <UrgencyBadge urgency={task.urgency} />
                <StatusBadge status={task.status} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
