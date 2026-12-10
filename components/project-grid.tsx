import Link from "next/link";
import { formatDueDate } from "@/lib/due-date";
import type { Project, ProjectSummary } from "@/lib/store";
import { DueBadge, StatusBadge } from "./badges";
import { ProgressBar } from "./progress-bar";
import { ProjectCompletionCelebration } from "./project-completion-celebration";

export function ProjectGrid({ projects }: { projects: (Project & ProjectSummary)[] }) {
  if (projects.length === 0) {
    return (
      <p className="rounded-xl border border-dashed border-zinc-300 bg-white p-8 text-center text-sm text-zinc-500">
        조건에 맞는 프로젝트가 없어요.
      </p>
    );
  }

  return (
    <ul className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {projects.map((project) => (
        <li key={project.id} className="relative min-w-0">
          <Link
            href={`/projects/${project.id}`}
            className="flex h-full min-w-0 flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 transition hover:border-brand hover:bg-brand-soft/50 hover:shadow-sm sm:p-5"
          >
            <div className="min-w-0">
              <h3 className="break-words font-semibold text-zinc-900">{project.title}</h3>
              {project.description && (
                <p className="mt-1 line-clamp-2 break-words text-sm text-zinc-500">{project.description}</p>
              )}
              <p className={`mt-2 break-words text-xs ${project.imminent ? "font-semibold text-brand-ink" : "text-zinc-500"}`}>
                {project.dueDate ? `마감 ${formatDueDate(project.dueDate)}` : "마감일 없음"}
              </p>
            </div>
            <div className="mt-auto min-w-0">
              <div className="mb-1.5 flex justify-between gap-2 text-xs font-medium text-zinc-600">
                <span>
                  {project.doneCount} / {project.taskCount}개 완료
                </span>
                <span>{project.progress}%</span>
              </div>
              <ProgressBar value={project.progress} />
              <div className="mt-2 flex items-center justify-between gap-2 text-xs text-zinc-500">
                <span>{project.taskCount}개 업무</span>
                <span className="flex items-center gap-1.5">
                  <DueBadge daysLeft={project.daysLeft} imminent={project.imminent} />
                  <StatusBadge status={project.status} />
                </span>
              </div>
            </div>
          </Link>
          <ProjectCompletionCelebration
            doneCount={project.doneCount}
            taskCount={project.taskCount}
          />
        </li>
      ))}
    </ul>
  );
}
