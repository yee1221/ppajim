import { Suspense } from "react";
import Link from "next/link";
import { getStore } from "@/lib/db";
import { NewProjectButton } from "@/components/new-project-button";

export default function DashboardPage() {
  return (
    <div className="flex flex-col gap-8">
      <section className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wider text-zinc-500">
            PROJECT DASHBOARD
          </p>
          <h1 className="mt-1 text-2xl font-bold text-zinc-900">나의 프로젝트</h1>
          <p className="mt-1 text-sm text-zinc-500">
            프로젝트별 진행 상황을 한눈에 관리해 보세요.
          </p>
        </div>
        <NewProjectButton />
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold text-zinc-900">프로젝트 목록</h2>
        {/* DB는 요청마다 새로 읽어야 하므로 Suspense 안에서 읽는다 (cacheComponents) */}
        <Suspense fallback={<p className="text-sm text-zinc-400">불러오는 중…</p>}>
          <ProjectList />
        </Suspense>
      </section>
    </div>
  );
}

async function ProjectList() {
  const store = await getStore();
  const projects = await store.listProjects();

  return (
    <ul className="grid gap-4 sm:grid-cols-2">
      {projects.map((project) => (
        <li key={project.id}>
          <Link
            href={`/projects/${project.id}`}
            className="block h-full rounded-xl border border-zinc-200 bg-white p-5 transition hover:border-brand hover:shadow-sm"
          >
            <h3 className="font-semibold text-zinc-900">{project.title}</h3>
            {project.description && (
              <p className="mt-1 text-sm text-zinc-500">{project.description}</p>
            )}
          </Link>
        </li>
      ))}
    </ul>
  );
}
